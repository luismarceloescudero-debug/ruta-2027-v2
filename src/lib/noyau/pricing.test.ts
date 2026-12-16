import { describe, it, expect } from 'vitest';
import {
  precioNoche,
  aARS,
  leerMonto,
  cent,
  rangoDeFilas,
  veredictoDe,
  topeDe,
  semaforo,
  ipcFactor,
  precioGuardado,
} from './index';

describe('Núcleo - Precios y Monedas', () => {
  const PRM = {
    nafta: 2150,
    consumoRuta: 7,
    consumoCiudad: 10,
    tanque: 50,
    frontera: 90000,
    usd: 1570,
    clp: 1.65,
    brl: 285,
    uyu: 39,
    comAR: 45000,
    comCL: 60000,
    comOT: 70000,
    aloj0: 60000,
    aloj1: 110000,
    aloj2: 190000,
    micro: 85,
    avionFijo: 120000,
    avionKm: 80,
  };

  it('leerMonto extrae el monto con símbolo', () => {
    expect(leerMonto('$45.000 la noche')).toBe(45000);
    expect(leerMonto('USD 120')).toBe(120);
    expect(leerMonto('CLP 50.000')).toBe(50000);
  });

  it('precioNoche devuelve null si no es alojamiento', () => {
    const p = { tipo: 'gastronomia', precio: '$10.000', region: 'Patagonia' };
    expect(precioNoche(p, PRM, 2)).toBeNull();
  });

  it('precioNoche convierte monedas y ajusta por capacidad', () => {
    const p = { tipo: 'alojamiento', precio: 'USD 100 la noche para 4', region: 'Patagonia' };
    const res = precioNoche(p, PRM, 2); // 2 personas, cap 4 => 1 unidad
    expect(res).toBeGreaterThan(0);
    expect(res).toBeLessThan(200000);
  });

  it('aARS convierte correctamente', () => {
    expect(aARS(100, 'USD', PRM)).toBe(157000);
    expect(aARS(1000, 'CLP', PRM)).toBe(1650);
  });

  it('cent redondea a centavos', () => {
    expect(cent(123.456)).toBe(12346);
    expect(cent(100)).toBe(10000);
  });

  it('rangoDeFilas calcula min/prob/max con incertidumbre', () => {
    const filas = [{ rubro: 'alojamiento', origen: 'guardado', centavos: 100000, sem: 'amarillo' }];
    const r = rangoDeFilas(filas);
    expect(r.min).toBeLessThan(1000);
    expect(r.prob).toBe(1000);
    expect(r.max).toBeGreaterThan(1000);
  });

  it('veredictoDe devuelve entra/tal_vez/se_pasa', () => {
    const rango = { min: 900, prob: 1000, max: 1100 };
    expect(veredictoDe(rango, 1200)).toBe('entra');
    expect(veredictoDe(rango, 1000)).toBe('tal_vez');
    expect(veredictoDe(rango, 800)).toBe('se_pasa');
  });

  it('topeDe respeta modo aprox/max', () => {
    const planMax = { modo: 'max' };
    const planAprox = { modo: 'aprox' };
    expect(topeDe(planMax, 1000)).toBe(1000);
    expect(topeDe(planAprox, 1000)).toBe(1150);
  });

  it('semaforo clasifica según origen y antigüedad', () => {
    const hoy = Date.now();
    expect(semaforo('cotizacion', '', hoy, false)).toBe('verde');
    expect(
      semaforo('oficial', new Date(hoy - 2 * 864e5).toISOString().slice(0, 10), hoy, false)
    ).toBe('verde');
    expect(
      semaforo('oficial', new Date(hoy - 40 * 864e5).toISOString().slice(0, 10), hoy, false)
    ).toBe('amarillo');
    expect(semaforo('guardado', '', hoy, false)).toBe('rojo');
  });

  it('ipcFactor ajusta por inflación si hay datos', () => {
    const ref = {
      ipc: [
        { mes: '2027-01', indice: 100 },
        { mes: '2027-06', indice: 120 },
      ],
      ipcHasta: '2027-06',
    };
    expect(ipcFactor(ref, '2027-01')).toBe(1.2);
    expect(ipcFactor(ref, '2027-06')).toBe(1);
    expect(ipcFactor(ref, '2027-07')).toBeNull();
  });
});
