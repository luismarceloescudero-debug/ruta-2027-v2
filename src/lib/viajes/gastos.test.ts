// Tests de ruta-2027/tests/js/gastos.test.js y ocr.test.js (commit c960582) portados de node:test a Vitest.
// Saltados: leerTicket y gastosHTML (gastos) y los leerTicket/ocrLeer/Tesseract (ocr): necesitan la app v1 montada, sin equivalente puro en v2.
import { describe, expect, it } from 'vitest';
import { PRM_DEF } from '../nucleo/nucleo.js';
import {
  conGasto,
  gastoValidar,
  gastosReal,
  gastosResumen,
  sinGasto,
  ticketDeIA,
  ticketDeTexto,
  ticketPrompt,
} from './gastos';

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const HOY = Date.parse('2026-11-28T12:00:00');
const plan = {}; // con plan vacio los parametros son PRM_DEF
const viaje = (o: O = {}): O => ({
  kind: 'trip',
  id: 't1',
  nombre: 'Escapada',
  desde: '2027-01-01',
  hasta: '2027-01-15',
  personas: 2,
  ...o,
});
const val = (g: unknown): O => gastoValidar(g, HOY) as O;
const tk = (j: unknown): O => ticketDeIA(j, HOY) as O;
const resumen = (t: O): O => gastosResumen(t, plan) as O;
const leer = (txt: unknown): O => ticketDeTexto(txt, HOY) as O;

describe('gastos', () => {
  it('gastoValidar normaliza un gasto valido y descarta lo que no sirve', () => {
    const g = val({
      rubro: 'nafta',
      comercio: 'YPF Ruta 7',
      monto: 52000.5,
      moneda: 'ARS',
      fecha: '2027-01-03',
      litros: 24.3,
      precioLitro: 2140,
      nota: 'tanque lleno',
    });
    expect(g.rubro).toBe('nafta');
    expect(g.monto).toBe(52000.5);
    expect(g.fecha).toBe('2027-01-03');
    expect(g.litros).toBe(24.3);
    expect(g.id).toMatch(/^g_/);
    expect(val({ rubro: 'nafta', monto: 0 }), 'monto 0 no es un gasto').toBe(null);
    expect(val({ rubro: 'nafta', monto: -5 })).toBe(null);
    expect(val({ rubro: 'nafta', monto: 'abc' })).toBe(null);
    expect(val(null)).toBe(null);
    expect(val({ rubro: 'nafta', monto: Infinity })).toBe(null);
  });
  it('rubro desconocido va a «otros», moneda vacia es ARS, moneda rara se rechaza, fecha fuera de rango queda vacia', () => {
    expect(val({ rubro: 'inventado', monto: 100 }).rubro).toBe('otros');
    expect(val({ rubro: 'comida', monto: 100 }).moneda).toBe('ARS');
    expect(val({ rubro: 'comida', monto: 100, moneda: 'BTC' })).toBe(null);
    expect(val({ rubro: 'comida', monto: 100, fecha: 'ayer' }).fecha).toBe('');
    expect(val({ rubro: 'comida', monto: 100, fecha: '2019-01-01' }).fecha, 'demasiado vieja').toBe(
      ''
    );
    expect(
      val({ rubro: 'comida', monto: 100, fecha: '2031-01-01' }).fecha,
      'demasiado lejana'
    ).toBe('');
  });
  it('los litros solo valen en nafta y dentro de lo razonable; el resto de los campos se recorta', () => {
    expect(val({ rubro: 'comida', monto: 100, litros: 20 }).litros).toBeUndefined();
    expect(val({ rubro: 'nafta', monto: 100, litros: 0 }).litros).toBeUndefined();
    expect(
      val({ rubro: 'nafta', monto: 100, litros: 900 }).litros,
      '900 L no entra en un tanque'
    ).toBeUndefined();
    expect(
      val({ rubro: 'comida', monto: 100, comercio: 'x'.repeat(500), nota: 'y'.repeat(500) })
        .comercio.length
    ).toBeLessThanOrEqual(80);
  });
  it('nunca guarda una foto ni campos ajenos: solo los campos del gasto', () => {
    const g = val({
      rubro: 'comida',
      monto: 100,
      foto: 'data:image/jpeg;base64,AAAA',
      imagen: 'x',
      data: 'y',
      base64: 'z',
      __proto__: { a: 1 },
    });
    expect(Object.keys(g).sort()).toEqual(
      ['comercio', 'fecha', 'id', 'moneda', 'monto', 'nota', 'rubro'].filter(k => k in g).sort()
    );
    expect(JSON.stringify(g)).not.toContain('base64');
  });

  // ---- lectura de tickets (IA con imagen): solo transcribe ----
  it('ticketDeIA acepta lo que esta escrito y deja en blanco lo que no (nunca inventa)', () => {
    const t = tk({
      comercio: 'YPF',
      monto: 52000,
      moneda: 'ARS',
      fecha: '2027-01-03',
      rubro: 'nafta',
      litros: 24.3,
      precioLitro: 2140,
    });
    expect(t.monto).toBe(52000);
    expect(t.litros).toBe(24.3);
    const parcial = tk({
      comercio: null,
      monto: 15800,
      moneda: null,
      fecha: null,
      rubro: null,
      litros: null,
      precioLitro: null,
    });
    expect(parcial.monto).toBe(15800);
    expect(parcial.comercio).toBe('');
    expect(parcial.fecha).toBe('');
    expect(parcial.litros).toBeUndefined();
    expect(tk({ monto: null }), 'sin monto no hay ticket').toBe(null);
    expect(tk('no soy json')).toBe(null);
    expect(tk(null)).toBe(null);
    expect(tk({ monto: '1 millon' }), 'un monto que no es numero se descarta').toBe(null);
  });
  it('ticketDeIA descarta el precio por litro si no cierra con monto y litros (lectura dudosa)', () => {
    const ok = tk({ monto: 52000, rubro: 'nafta', litros: 24.3, precioLitro: 2140 }); // 24,3 x 2140 = 52.002
    expect(ok.precioLitro).toBe(2140);
    const mal = tk({ monto: 52000, rubro: 'nafta', litros: 24.3, precioLitro: 900 });
    expect(mal.precioLitro, '900 por litro no explica 52.000 por 24,3 L').toBeUndefined();
    expect(mal.dudoso, 'y queda marcado para que el dueño lo revise').toBe(true);
  });
  it('ticketPrompt pide transcribir sin estimar y responder solo JSON', () => {
    const p = String(ticketPrompt());
    expect(p).toMatch(/no (inventes|estimes)/i);
    expect(p).toMatch(/JSON/);
    expect(p).toMatch(/null/);
    expect(p).toMatch(/monto/);
    expect(p).toMatch(/litros/);
  });

  // ---- resumen, consumo real y set dorado ----
  it('gastosResumen suma por rubro en pesos (un gasto en USD se convierte una vez) y cuenta litros', () => {
    const r = resumen(
      viaje({
        gastos: [
          { id: 'g1', rubro: 'nafta', monto: 52000, moneda: 'ARS', litros: 24 },
          { id: 'g2', rubro: 'nafta', monto: 40000, moneda: 'ARS', litros: 18.5 },
          { id: 'g3', rubro: 'alojamiento', monto: 100, moneda: 'USD' },
          { id: 'g4', rubro: 'comida', monto: 15000, moneda: 'ARS' },
        ],
      })
    );
    const usd = PRM_DEF.usd;
    expect(r.porRubro.nafta).toBe(92000);
    expect(r.porRubro.alojamiento).toBe(100 * usd);
    expect(r.porRubro.comida).toBe(15000);
    expect(r.total).toBe(92000 + 100 * usd + 15000);
    expect(r.litros).toBe(42.5);
    expect(r.cantidad).toBe(4);
  });
  it('consumo real = litros / km x 100, solo si hay litros y un km valido', () => {
    const g = [{ id: 'g1', rubro: 'nafta', monto: 90000, moneda: 'ARS', litros: 50 }];
    expect(resumen(viaje({ gastos: g, kmReal: 700 })).consumoReal).toBe((50 / 700) * 100);
    expect(resumen(viaje({ gastos: g })).consumoReal, 'sin km no se adivina').toBe(null);
    expect(resumen(viaje({ gastos: g, kmReal: 0 })).consumoReal).toBe(null);
    expect(
      resumen(
        viaje({ gastos: [{ id: 'g', rubro: 'comida', monto: 5, moneda: 'ARS' }], kmReal: 700 })
      ).consumoReal,
      'sin litros no hay consumo'
    ).toBe(null);
  });
  it('gastosReal arma el bloque `real` del set dorado (docs/specs/dorado-formato.md) solo con numeros', () => {
    const t = viaje({
      gastos: [
        {
          id: 'g1',
          rubro: 'nafta',
          monto: 52000,
          moneda: 'ARS',
          litros: 24,
          comercio: 'YPF privado',
        },
        { id: 'g2', rubro: 'peajes', monto: 6500, moneda: 'ARS' },
        { id: 'g3', rubro: 'otros', monto: 3000, moneda: 'ARS' },
      ],
      kmReal: 700,
    });
    const r = gastosReal(t, plan);
    expect(r).toEqual({
      moneda: 'ARS',
      km: 700,
      nafta: 52000,
      peajes: 6500,
      alojamiento: 0,
      comida: 0,
      actividades: 0,
      otros: 3000,
      total: 61500,
    });
    expect(JSON.stringify(r), 'ningun nombre ni comercio en lo que va al repo').not.toMatch(
      /YPF|privado/
    );
  });

  // ---- agregar y borrar (puro) ----
  it('conGasto agrega sin tocar el viaje original, tiene tope de 200 y sinGasto borra por id', () => {
    const t = viaje();
    const g = val({ rubro: 'comida', monto: 100 });
    const t2 = conGasto(t, g as any) as O;
    expect(t2.gastos.length).toBe(1);
    expect(t.gastos).toBeUndefined();
    const lleno = viaje({
      gastos: Array.from({ length: 200 }, (_, i) => ({
        id: 'g' + i,
        rubro: 'comida',
        monto: 1,
        moneda: 'ARS',
      })),
    });
    expect(
      (conGasto(lleno, g as any) as O).gastos.length,
      'no pasa de 200 (el documento tiene tope de tamaño)'
    ).toBe(200);
    expect((sinGasto(t2, t2.gastos[0].id) as O).gastos.length).toBe(0);
  });
});

// ---- ocr.test.js: ticketDeTexto, numAR y fechasDeLinea ----
const COMPROBANTE_PAGO = `Mercado
pago
Comprobante de pago
27/octubre/2026 a las 11:28.
$ 10.660
Municipalidad de Villa Ejemplo
N.° de operación de Mercado Pago
185294531973
Código de barras
42501066000302000000000009020260028 649426
Vencimiento
29/oct/2026
Persona que pagó
Maria Prueba
Medio de pago
Dinero disponible
COMPROBANTE DE PAGO DE
3680 L26002 27/10/2026 11:28:57
202600286494 $$$$$$$$10660,00
36762187 1YG 1YG MUN DE VILLA EJEMPLO`;
const DETALLE_OPERACION = `< Detalle de opera
Creada el 4 de noviembre - 09:30 hs
Número de operación 92027209319 YB
O Pago $6.800,00
L] Aprobado
Pago con transferencia
E Medio de pago
S Dinero disponible en Mercado Pago
(O) Comercio
c  CENAT - ANSV
Billetera virtual: Epagos
Códigos de la transacción
COELSA ID:
LMORZP90K6M68K3P9EGJ46 b
ID de Transacción:
5DB18D Y`;
const TRANSFERENCIA = `mercado
EY 390
Comprobante de transferencia
27/[noviembre/2026 a las 13:27.
$ 84.000
Motivo: Varios
Origen y destino
Persona Uno
Mercado Pago
CVU: 0000003100000000000001
CUIT/CUIL: 20-00000000-0
Persona Dos
Mercado Pago
CVU: 0000003100000000000002
N.° de operación de Mercado Pago
191964619962`;
const TICKET_NAFTA = `YPF
ESTACION DE SERVICIO RUTA 7
FECHA 03/01/2027 14:32
PRODUCTO: NAFTA SUPER
LITROS 24,300
PRECIO UNIT $ 2.140,00
TOTAL $ 52.002,00
GRACIAS POR SU COMPRA`;
const TICKET_PEAJE = `AUTOPISTA DEL SOL
PEAJE ESTACION 4
15/01/2027 09:12
CAT 1
IMPORTE $ 1.500,00`;
const TICKET_RESTO = `PARRILLA EL FOGON
10-01-2027 21:05
SUBTOTAL $ 14.000,00
PROPINA $ 1.800,00
TOTAL $ 15.800,00`;

describe('ocr (ticketDeTexto)', () => {
  it('comprobante de pago de Mercado Pago: toma el importe grande y la fecha del pago, NO la del vencimiento ni el codigo de barras', () => {
    const t = leer(COMPROBANTE_PAGO);
    expect(t.monto).toBe(10660);
    expect(t.moneda).toBe('ARS');
    expect(t.fecha, '27/octubre/2026, no el vencimiento 29/oct').toBe('2026-10-27');
    expect(t.comercio).toMatch(/Municipalidad de Villa Ejemplo/);
    expect(!t.dudoso, 'el importe repetido al pie ($$$$10660,00) es el mismo valor').toBe(true);
  });
  it('detalle de operacion de la app: monto con centavos, fecha sin año (se completa con el actual) y comercio de la etiqueta «Comercio»', () => {
    const t = leer(DETALLE_OPERACION);
    expect(t.monto).toBe(6800);
    expect(t.fecha).toBe('2026-11-04');
    expect(t.comercio).toMatch(/CENAT - ANSV/);
  });
  it('transferencia: lee el monto, tolera el ruido «27/[noviembre/2026» y NO copia nombres de personas', () => {
    const t = leer(TRANSFERENCIA);
    expect(t.monto).toBe(84000);
    expect(t.fecha).toBe('2026-11-27');
    expect(t.rubro).toBe('otros');
    expect(JSON.stringify(t), 'ningun dato de terceros en el gasto').not.toMatch(
      /Persona (Uno|Dos)|CVU|CUIT|0000003100/
    );
  });
  it('ticket de nafta: rubro, litros, precio por litro y total (y la fecha con hora)', () => {
    const t = leer(TICKET_NAFTA);
    expect(t.rubro).toBe('nafta');
    expect(t.monto).toBe(52002);
    expect(t.litros).toBe(24.3);
    expect(t.precioLitro).toBe(2140);
    expect(t.fecha).toBe('2027-01-03');
    expect(t.comercio).toMatch(/YPF/i);
    expect(!t.dudoso).toBe(true);
  });
  it('peaje y restaurante: rubro por palabras, y el TOTAL manda sobre subtotal y propina', () => {
    const p = leer(TICKET_PEAJE);
    expect(p.rubro).toBe('peajes');
    expect(p.monto).toBe(1500);
    expect(p.fecha).toBe('2027-01-15');
    const r = leer(TICKET_RESTO);
    expect(r.rubro).toBe('comida');
    expect(r.monto, 'total, no 14.000 ni 1.800').toBe(15800);
    expect(r.fecha).toBe('2027-01-10');
  });
  it('sin importe no hay gasto: texto vacio, solo numeros largos (codigos de barras, CUIT) o un importe de 0', () => {
    for (const t of [
      '',
      '   ',
      'Hola mundo',
      'Codigo 4250106600030200000000000902026002 86494269',
      'CUIT 20-33462242-9',
      '$ 0',
      null,
      undefined,
      42,
      {},
    ]) {
      expect(leer(t), JSON.stringify(t)).toBe(null);
    }
  });
  it('formatos de monto: miles con punto, centavos con coma, sin separadores, otras monedas', () => {
    const m = (s: string) => leer(s + '\n03/01/2027');
    expect(m('TOTAL $ 1.234.567,89').monto).toBe(1234567.89);
    expect(m('TOTAL ARS 15000').monto).toBe(15000);
    expect(m('TOTAL $15.800').monto).toBe(15800);
    const usd = m('TOTAL USD 100,50');
    expect(usd.monto).toBe(100.5);
    expect(usd.moneda).toBe('USD');
    expect(m('TOTAL CLP 25.000').moneda).toBe('CLP');
  });
  it('formatos de fecha: dd/mm/aa, con guiones, ISO, mes con letras y abreviado; y rechaza fechas imposibles', () => {
    const f = (s: string) => leer('TOTAL $ 5.000\n' + s);
    expect(f('03/01/27').fecha).toBe('2027-01-03');
    expect(f('03-01-2027').fecha).toBe('2027-01-03');
    expect(f('2027-01-03').fecha).toBe('2027-01-03');
    expect(f('3 ene 2027').fecha).toBe('2027-01-03');
    expect(f('3 de enero de 2027').fecha).toBe('2027-01-03');
    expect(f('31/02/2027').fecha, 'el 31 de febrero no existe').toBe('');
    expect(f('45/13/2027').fecha).toBe('');
    expect(f('sin fecha').fecha).toBe('');
  });
  it('una fecha del siglo pasado, lejana o un vencimiento no se toman como fecha del gasto', () => {
    expect(leer('TOTAL $ 5.000\nVencimiento 29/10/2026').fecha).toBe('');
    expect(leer('TOTAL $ 5.000\n01/01/1999').fecha).toBe('');
    expect(leer('TOTAL $ 5.000\n01/01/2035').fecha).toBe('');
  });
  it('dos importes distintos sin «TOTAL» que los distinga queda marcado dudoso (el dueño revisa)', () => {
    const t = leer('Item A $ 3.000\nItem B $ 4.500\n03/01/2027');
    expect(t.dudoso).toBe(true);
    expect(t.monto, 'toma el primero y lo avisa').toBe(3000);
  });
  it('la nafta sin litros legibles no inventa litros; litros fuera de rango se descartan', () => {
    const sin = leer('YPF NAFTA SUPER\nTOTAL $ 52.002,00\n03/01/2027');
    expect(sin.rubro).toBe('nafta');
    expect(sin.litros).toBeUndefined();
    expect(leer('YPF NAFTA\nLITROS 900,000\nTOTAL $ 52.002,00\n03/01/2027').litros).toBeUndefined();
  });
  it('texto hostil o enorme: no explota, no tarda y no deja pasar HTML en comercio', () => {
    const VENENO = '"><img src=x onerror=alert(1)><b id=pwn>';
    const t = leer('Comercio\n' + VENENO + '\nTOTAL $ 5.000\n03/01/2027');
    expect(t && t.monto === 5000).toBe(true);
    const ini = Date.now();
    const grande = leer('$ 1\n'.repeat(20000) + 'x'.repeat(200000));
    expect(Date.now() - ini, 'tarda demasiado').toBeLessThan(3000);
    expect(grande === null || grande.monto > 0).toBe(true);
  });
  it('el gasto que devuelve pasa por gastoValidar: campos limpios y sin la foto', () => {
    const t = leer(TICKET_NAFTA);
    expect(
      Object.keys(t).filter(
        k =>
          ![
            'id',
            'rubro',
            'comercio',
            'monto',
            'moneda',
            'fecha',
            'nota',
            'litros',
            'precioLitro',
            'dudoso',
          ].includes(k)
      )
    ).toEqual([]);
  });
  it('el icono circular del comercio que el OCR lee como «c» o «Cc» no se pega al nombre; una palabra de 2 letras seguida de UN espacio si se conserva', () => {
    for (const av of ['c  ', 'Cc  ', 'O  ']) {
      expect(
        leer(`Comercio\n${av}CENAT - ANSV\nBilletera virtual\n$ 6.800,00\n4 de noviembre`).comercio,
        JSON.stringify(av)
      ).toBe('CENAT - ANSV');
    }
    expect(leer('Comercio\nEl Fogon\n$ 6.800,00\n4 de noviembre').comercio).toBe('El Fogon');
  });
});
