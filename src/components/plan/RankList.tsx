'use client';

import { usePlan } from '@/lib/store/usePlan';
import { usePlaces } from '@/lib/store/usePlaces';
import { MapPin, BadgeCheck, BadgeAlert } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const PRM_DEF = {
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

function hav(a: [number, number], b: [number, number]) {
  const R = 6371,
    r = x => (x * Math.PI) / 180,
    dl = r(b[0] - a[0]),
    dn = r(b[1] - a[1]);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const PASOS = [
  ['Cristo Redentor', -32.82, -70.07, 1],
  ['Pehuenche', -35.98, -70.39, 1],
  ['Pino Hachado', -38.66, -70.89, 1],
  ['Mamuil Malal', -39.58, -71.47, 1],
  ['Cardenal Samoré', -40.71, -71.94, 1],
  ['Agua Negra', -30.19, -69.82, 1],
  ['Jama', -23.24, -67.03, 0],
  ['Integración Austral', -52.15, -69.51, 0],
];
function ruta(orig: [number, number], dest: [number, number], cruzaCL: boolean) {
  if (!cruzaCL) return { km: hav(orig, dest) * 1.25, paso: '', inv: false };
  let best = null;
  PASOS.forEach(([n, la, lo, inv]) => {
    const km = (hav(orig, [la, lo]) + hav([la, lo], dest)) * 1.25;
    if (!best || km < best.km) best = { km, paso: n, inv };
  });
  return best!;
}

export function RankList() {
  const {
    monto,
    moneda,
    modo,
    transporte,
    horas,
    personas,
    salida,
    desde,
    hasta,
    nivel,
    paises,
    zonas,
    excl,
  } = usePlan();
  const places = usePlaces(s =>
    s.places.filter(p => p.tipo !== 'tip' && !excl.includes(p.localidad))
  );

  if (!monto || !desde || !hasta || !salida)
    return (
      <section className="card">
        <h2 className="font-display mb-2 text-xl">¿Qué rinde más?</h2>
        <p className="text-muted">Completá presupuesto, fechas y salida para ver el ranking.</p>
      </section>
    );

  const nNoches = (parse(hasta) - parse(desde)) / 86400000;
  const PRM = { ...PRM_DEF, ...(nNoches > 0 ? {} : {}) };
  const orig = [0, 0]; // TODO: geocodificar salida
  const lista = places
    .filter(p => p.lat && p.lng)
    .map(p => {
      const dest = [p.lat!, p.lng!];
      const cruza = p.pais === 'Chile' && !/chile/i.test(salida);
      const rt = ruta(orig, dest, cruza);
      const km = rt.km;
      const hrs =
        transporte === 'auto' ? km / 75 : transporte === 'micro' ? km / 65 : 2.5 + km / 600;
      const hmax = transporte === 'auto' ? horas : 12;
      const nochesPaso = hrs > hmax ? Math.ceil(hrs / hmax) - 1 : 0;
      const nochesDest = nNoches - 2 * nochesPaso;
      if (nochesDest < 1) return null;
      const costoNafta = (km / 100) * PRM.consumoRuta * PRM.nafta;
      const costoAloj = PRM[`aloj${nivel}`] * Math.max(1, Math.ceil(personas / 2));
      const total =
        costoNafta +
        costoAloj * nochesDest +
        personas *
          (nNoches + 1) *
          (p.pais === 'Argentina' ? PRM.comAR : p.pais === 'Chile' ? PRM.comCL : PRM.comOT);
      const entra = modo === 'max' ? total <= +monto : total <= +monto * 1.15;
      return { p, km, hrs, nochesPaso, nochesDest, total, entra, paso: rt.paso };
    })
    .filter(Boolean)
    .sort((a, b) => (a!.entra === b!.entra ? a!.total - b!.total : b!.entra ? 1 : -1));

  if (!lista.length)
    return (
      <section className="card">
        <h2 className="font-display mb-2 text-xl">¿Qué rinde más?</h2>
        <p className="text-muted">No hay destinos viables con esos filtros.</p>
      </section>
    );

  return (
    <section className="card">
      <h2 className="font-display mb-2 text-xl">¿Qué rinde más con tu plata?</h2>
      <p className="text-muted mb-4">Ordenados por viabilidad y costo total estimado.</p>
      <div className="space-y-3">
        {lista.slice(0, 5).map((item, i) => (
          <div key={item.p.id} className="border-line bg-card2 rounded-xl border p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="bg-ruta text-asfalto rounded px-2 py-0.5 text-sm font-bold">
                  {i + 1}
                </span>
                <div>
                  <p className="font-bold">{item.p.nombre}</p>
                  <p className="text-muted text-xs">
                    {item.p.localidad}, {item.p.provincia} · {item.p.pais}
                  </p>
                </div>
              </div>
              <span className={item.entra ? 'badge-check' : 'badge-alert'}>
                {item.entra ? 'Entra' : 'Se pasa'} ·{' '}
                {Math.round(item.total).toLocaleString('es-AR')} {moneda}
              </span>
            </div>
            <div className="text-muted mt-2 flex flex-wrap gap-4 text-sm">
              <span>
                <MapPin className="mr-1 inline h-3 w-3" /> {Math.round(item.km)} km ·{' '}
                {item.hrs.toFixed(1)} h
              </span>
              <span>
                {item.nochesDest} noches destino · {item.nochesPaso * 2} noches paso
              </span>
              {item.paso && <span>Paso: {item.paso}</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
