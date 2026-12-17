// gastosHTML y bindGastos de ruta-2027/index.html (c960582): lista, total, consumo real, formulario, leer un ticket
// (OCR en el celular o IA) y el resumen para el set dorado. La foto no se guarda.
import { useRef, useState } from 'react';
import { useDatos } from '@/lib/DatosContext';
import { iaJson } from '@/lib/ia';
import { money } from '@/lib/planear/plan';
import type { Doc } from '@/lib/respaldo';
import {
  conGasto,
  GASTO_MONEDAS,
  GASTO_RUBRO_TXT,
  GASTO_RUBROS,
  gastosReal,
  gastosResumen,
  gastoValidar,
  sinGasto,
} from '@/lib/viajes/gastos';
import { leerTicket, ocrCortar, ocrLeer } from '@/lib/viajes/ticket';
import { fmtDate } from '@/lib/viajes/viajes';
import { prmDe } from '@/lib/nucleo/nucleo.js';

type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const numL = (x: unknown) =>
  (+(x as number) || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const num = (v: string) => parseFloat(String(v).replace(/\./g, '').replace(',', '.'));
const VACIO = { rubro: 'nafta', comercio: '', monto: '', moneda: 'ARS', fecha: '', litros: '' };

export function Gastos({ t, plan, ia }: { t: O; plan: unknown; ia: boolean }) {
  const { guardar, avisoDeError } = useDatos();
  const [f, setF] = useState(VACIO);
  const [st, setSt] = useState('');
  const [km, setKm] = useState(+t.kmReal > 0 ? String(t.kmReal).replace('.', ',') : '');
  const R = gastosResumen(t, plan),
    l: O[] = Array.isArray(t.gastos) ? t.gastos : [],
    r = prmDe(plan);
  // El viaje más nuevo: el que llega de los datos o el último que se mandó a guardar (km y gasto a la vez no se pisan)
  const ult = useRef({ t, enviado: null as O | null });
  if (ult.current.t !== t) ult.current = { t, enviado: null };
  const cur = () => ult.current.enviado || ult.current.t;
  const g1 = async (nt: O) => {
    ult.current.enviado = nt;
    try {
      await guardar(nt as Doc);
      return true;
    } catch (e) {
      ult.current.enviado = null; // no se guardó: lo próximo parte de lo que hay
      setSt(avisoDeError(e));
      return false;
    }
  };
  const agregar = async () => {
    const g = gastoValidar(
      {
        rubro: f.rubro,
        comercio: f.comercio,
        monto: num(f.monto),
        moneda: f.moneda,
        fecha: f.fecha,
        litros: num(f.litros),
      },
      Date.now()
    );
    if (!g) return setSt('Poné un monto mayor que 0.');
    if (await g1(conGasto(cur(), g))) {
      setF(VACIO);
      setSt('');
    }
  };
  const cambiarKm = async () => {
    const k = num(km),
      nt = { ...cur() };
    if (k > 0 && k < 50000) nt.kmReal = k;
    else delete nt.kmReal;
    if (nt.kmReal === cur().kmReal) return; // sin cambios no se escribe
    await g1(nt);
  };
  const foto = async (file: File | undefined) => {
    if (!file) return;
    setSt('Leyendo el ticket… (la primera vez baja unos 6 MB)');
    const res = await leerTicket(file, {
      ocr: ocrLeer,
      cortar: ocrCortar,
      ia: ia ? (p, img) => iaJson(p, { images: [img as File], reintentos: 1 }) : null,
    });
    if ('error' in res) return setSt(res.error);
    const k = res.ticket;
    setF({
      rubro: k.rubro,
      comercio: k.comercio,
      monto: String(k.monto).replace('.', ','),
      moneda: k.moneda,
      fecha: k.fecha,
      litros: k.litros ? String(k.litros).replace('.', ',') : '',
    });
    setSt(
      (res.via === 'ocr' ? 'Leído en tu teléfono: la foto no salió de acá. ' : 'Leído con IA. ') +
        (k.dudoso
          ? 'Hay datos dudosos: revisalos antes de agregar.'
          : !k.fecha
            ? 'No encontré la fecha: completala y tocá «Agregar gasto».'
            : 'Revisá los datos y tocá «Agregar gasto». La foto no se guarda.')
    );
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(gastosReal(t, plan), null, 1));
      setSt('Copiado: pegalo en el set dorado (solo números).');
    } catch {
      setSt('No pude copiar.');
    }
  };
  const campo = (k: keyof typeof VACIO) => ({
    value: f[k],
    onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }),
  });
  return (
    <>
      <label>Gastos reales</label>
      <div id="gbox">
        {l.length ? (
          <>
            <ul className="gl">
              {l.map(g => (
                <li key={g.id}>
                  <b>{GASTO_RUBRO_TXT[g.rubro] || 'Otros'}</b> {money(+g.monto, g.moneda || 'ARS')}
                  {g.litros ? (
                    <>
                      {' '}
                      <small>
                        {numL(g.litros)} L
                        {g.precioLitro ? ` a ${money(+g.precioLitro, g.moneda || 'ARS')}` : ''}
                      </small>
                    </>
                  ) : null}
                  <small>
                    {[g.comercio, g.fecha ? fmtDate(g.fecha) : ''].filter(Boolean).join(' · ')}
                    {g.nota ? ' — ' + g.nota : ''}
                  </small>
                  <button
                    type="button"
                    className="clearf"
                    aria-label="Borrar este gasto"
                    onClick={() => void g1(sinGasto(cur(), g.id))}
                  >
                    Borrar
                  </button>
                </li>
              ))}
            </ul>
            <p className="gtot">
              <b>Total gastado: {money(R.total, 'ARS')}</b>
              {R.consumoReal != null ? (
                <>
                  <br />
                  <small>
                    Consumo real de este viaje: {numL(R.consumoReal)} L/100 km (tu perfil:{' '}
                    {numL(r.consumoRuta)} en ruta, {numL(r.consumoCiudad)} en ciudad).
                  </small>
                </>
              ) : null}
            </p>
          </>
        ) : (
          <p className="hint">
            Todavía no cargaste gastos. Anotá lo que pagás para ver cuánto se parece a lo estimado.
          </p>
        )}
        <div className="gform">
          <select className="field" aria-label="Rubro" {...campo('rubro')}>
            {GASTO_RUBROS.map(k => (
              <option key={k} value={k}>
                {GASTO_RUBRO_TXT[k]}
              </option>
            ))}
          </select>
          <input
            className="field"
            maxLength={80}
            placeholder="Comercio (opcional)"
            aria-label="Comercio"
            {...campo('comercio')}
          />
          <div className="askrow">
            <input
              className="field"
              inputMode="decimal"
              placeholder="Monto"
              aria-label="Monto"
              {...campo('monto')}
            />
            <select className="field" aria-label="Moneda" {...campo('moneda')}>
              {GASTO_MONEDAS.map(k => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          <div className="askrow">
            <input className="field" type="date" aria-label="Fecha" {...campo('fecha')} />
            <input
              className="field"
              inputMode="decimal"
              placeholder="Litros (nafta)"
              aria-label="Litros"
              {...campo('litros')}
            />
          </div>
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => void agregar()}>
              Agregar gasto
            </button>
            <label className="btn" htmlFor="gFoto">
              Leer un ticket
            </label>
            <input
              type="file"
              id="gFoto"
              accept="image/*"
              hidden
              onChange={e => {
                const x = e.target.files?.[0];
                e.target.value = '';
                void foto(x);
              }}
            />
          </div>
          <div className="status" aria-live="polite">
            {st}
          </div>
        </div>
        <label htmlFor="gKm" className="hint">
          Km recorridos en total (odómetro): con eso se calcula cuánto gasta tu auto
        </label>
        <div className="askrow">
          <input
            className="field"
            id="gKm"
            inputMode="decimal"
            placeholder="ej. 700"
            aria-label="Kilómetros recorridos"
            value={km}
            onChange={e => setKm(e.target.value)}
            onBlur={() => void cambiarKm()}
          />
        </div>
        {l.length ? (
          <button type="button" className="btn ghost" onClick={() => void copiar()}>
            Copiar resumen para el set dorado
          </button>
        ) : null}
      </div>
    </>
  );
}
