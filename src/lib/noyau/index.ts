// ============================================================
//  NÚCLEO PURO (TS) — 100% testable, sin side-effects
//  Copiá la lógica exacta del HTML original función por función
// ============================================================

export const REGIONES = [ … ] as const;
export const TIPOS = { alojamiento:"Alojamiento", gastronomia:"Comida", naturaleza:"Naturaleza", experiencia:"Experiencia", tip:"Tip de viaje" } as const;
export const ESTADOS = { quiero:"Quiero ir", reservado:"Reservado", visitado:"Visitado" } as const;
export const COLOR = { alojamiento:"var(--alo)", gastronomia:"var(--gas)", naturaleza:"var(--nat)", experiencia:"var(--exp)", tip:"var(--tip)" } as const;

export const PRM_DEF = { nafta:2150, consumoRuta:7, consumoCiudad:10, tanque:50, frontera:90000, usd:1570, clp:1.65, brl:285, uyu:39, comAR:45000, comCL:60000, comOT:70000, aloj0:60000, aloj1:110000, aloj2:190000, micro:85, avionFijo:120000, avionKm:80 };

export function prmDe(plan: any) { /* … */ return { …PRM_DEF, …plan.prm }; }
export function hav(a: [number,number], b: [number,number]) { /* … */ return 0; }
export const PASOS: [string,number,number,number][] = [ … ];
export function ruta(orig: [number,number], dest: [number,number], cruzaCL: boolean) { /* … */ return { km:0, paso:"", inv:false }; }
export function aARS(v: number, cur: string, r: any) { /* … */ return v; }
export function leerMonto(s: string) { /* … */ return 0; }
export const PRECIO_PERSONA = /(por|x|p\/|cada)\s*persona|\/\s*persona|c\/u\b|por\s+pax/i;
export function precioNoche(p: any, r: any, pers: number) { /* … */ return null; }
export function aMoneda(v: number, de: string, a: string, r: any) { /* … */ return v; }
export const PRM_FECHA = "2026-11-12";
export const COSTO_KM = (r: any) => r.consumoRuta/100*r.nafta;
export const litrosViaje = (km: number, n: number, r: any) => (2*km*r.consumoRuta + 40*Math.max(0,n-1)*r.consumoCiudad)/100;
export const cent = (x: number) => Math.round(x*100);
export const DIA_MS = 864e5;
export const fechaMs = (f: any) => { /* … */ return 0; };
export function semaforo(origen: string, fecha: string, hoy: number, ajustado: boolean) { /* … */ return "rojo"; }
export function peajeDe(plan: any, k: string) { /* … */ return null; }
export const INCERT: Record<string, Record<string, number>> = { … };
export function incertFila(f: any) { /* … */ return 0.3; }
export function rangoDeFilas(filas: any[]) { /* … */ return { min:0, prob:0, max:0 }; }
export function veredictoDe(r: any, tope: number) { /* … */ return null; }
export const topeDe = (plan: any, montoARS: number) => plan.modo==="aprox"?montoARS*1.15:montoARS;
export const peorSem = (a: string[]) => a.includes("rojo")?"rojo":a.includes("amarillo")?"amarillo":a.length?"verde":"rojo";
export function ipcFactor(ref: any, mes: string) { /* … */ return null; }
export function conPrecioFecha(prev: any, precio: string, hoy: string) { /* … */ return prev; }
export function precioGuardado(p: any, r: any, pers: number, ref: any) { /* … */ return null; }
export function costoViaje(plan: any, d: any, r: any) { /* … */ return { filas:[], centavos:0, total:0, por:{}, sinTraslado:false, litros:0, tanques:0, autonomiaKm:0, sinPeajes:true }; }
export const PASOS_URL = "https://www.argentina.gob.ar/jefatura/comision-nacional-de-fronteras/alertas-de-pasos-internacionales";
export function pasosEnRuta(pts: [number,number][]) { /* … */ return []; }
export function mesesDe(desde: string, hasta: string) { /* … */ return new Set(); }
export function alertas(o: any) { /* … */ return []; }
export function alertasRuta(o: any, desde: string, hasta: string) { /* … */ return []; }
export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
export const totFilas = (cs: any[], def: number) => Array.isArray(cs)&&cs.length?cs.reduce((a,c)=>a+Math.sign(+c.monto||0)*Math.round(Math.abs(+c.monto||0)),0):def;
export const okPt = (x: any) => x&&x.lugar&&isFinite(+x.lat)&&isFinite(+x.lng)&&Math.abs(+x.lat)<=90&&Math.abs(+x.lng)<=180&&!(+x.lat===0&&+x.lng===0);
export const enc = (s: string) => encodeURIComponent(s);
export const PAIS_RE = /\b(argentina|chile|uruguay|paraguay|bolivia|brasil|brazil|peru)\b/;
export const lugarQ = (t: string) => { const s=String(t||"").split(",").map(x=>x.trim()).filter(Boolean).join(", "); return !s||PAIS_RE.test(norm(s))?s:s+", Argentina"; };
export function viaChile(o: [number,number], d: [number,number]) { /* … */ return null; }
export function pasosChile(o: [number,number], d: [number,number]) { /* … */ return { sal:[], ent:[] }; }
export function varianteChile(o: [number,number], d: [number,number], sal: string, ent: string) { /* … */ return null; }
export function variantesRuta(pts: [number,number][]) { /* … */ return []; }
export const kmTramo = (a: any, b: any) => hav([+a.lat,+a.lng],[+b.lat,+b.lng])*1.25;
export function puntoEnFrac(geom: [number,number][], frac: number) { /* … */ return [0,0]; }
export const nochesEnRuta = (horas: number, hmax: number) => { const n=horas>hmax&&hmax>0?Math.ceil(horas/hmax)-1:0; return Array.from({length:n},(_,k)=>(k+1)/(n+1)); };
export const nochesLinea = (t: string) => { const m=/(\d+)\s*noches/i.exec(t||"")||/noches? de paso\s*\((\d+)\)/i.exec(t||"")||/\bx\s*(\d+)\b/i.exec(t||""); return Math.max(1,+(m&&m[1])||1); };
export const esPasoAl = (a: any) => /paso/i.test(a.rol||"")||/noche[s]? de paso/i.test(a.nombre||"");
export const idxBase = (al: any[]) => { let i=al.findIndex(a=>/base/i.test(a.rol||"")); if(i<0) i=al.findIndex(a=>!esPasoAl(a)); return i<0?0:i; };
export const kmCreible = (a: any, b: any, k: number) => { const e=kmTramo(a,b), rc=e/1.25; return +k>0&&+k>=rc*0.95&&+k<=rc*3+5?+k:e; };
export const hTramo = (km: number, h: number) => +h>0&&km/+h<=130&&km/+h>=15?+h:km/75;
export function ajusteViaje(o: any, vIda: any, vVuelta: any, P: any, r: any, real: any) { /* … */ return null; }
export function sanearDetalle(d: any) { /* … */ return null; }
export const CONSULTA_TOPE_DIA = 10, CONSULTA_RECORDATORIO_DIAS = 5, CONSULTA_SIN_RESPUESTA_DIAS = 7;
export const MESES_TXT = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
export const isoOk = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(String(s||""))&&!isNaN(Date.parse(s));
export function rangoFechasTxt(d: string, h: string) { /* … */ return ""; }
export const limpiaLinea = (s: any) => String(s==null?"":s).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g," ").replace(/\s{2,}/g," ").trim();
export const MAIL_RE = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
export function armarConsulta(lugar: any, plan: any, firma: string) { /* … */ return null; }
export const contactoValido = (mail: string, wa: string) => { const c: any={}; const m=String(mail||"").trim(); const t=String(wa||"").replace(/[\s().-]/g,"").replace(/^\+/,""); if(MAIL_RE.test(m)) c.mail=m; if(/^\d{8,15}$/.test(t)) c.wa=t; return c; };
export function anotarConsulta(cs: any[], lugar: any, canal: string, hoy: string) { /* … */ return cs; }
export const diasEntre = (d: string, h: string) => (Date.parse(h)-Date.parse(d))/DIA_MS;
export const consultasDe = (cs: any[], lugar: any) => (Array.isArray(cs)?cs:[]).filter(e=>e&&typeof e==="object"&&lugar&&e.lugar===lugar.id);
export function puedeConsultar(cs: any[], lugar: any, canal: string, hoy: string) { /* … */ return { ok:false, motivo:"" }; }
export function sinRespuesta(cs: any[], lugar: any, hoy: string) { /* … */ return false; }
export function cotizacionValida(c: any) { /* … */ return null; }
export function precioCotizado(p: any, r: any, pers: number, fechas: any) { /* … */ return null; }
export function leerBuild(html: string) { const m=/const BUILD="([^"]*)"/.exec(html||""); return m?m[1]:""; }
export function versionTxt(b: string) { /* … */ return "versión de desarrollo"; }
export const FINDES = [ … ];
export const parse = (s: string) => { const [y,m,d]=s.split("-").map(Number); return new Date(y,m-1,d); };
export const nights = (a: string, b: string) => a&&b?Math.round((parse(b)-parse(a))/864e5):0;
// … (resto de funciones puras: GPX, ICS, Leaflet capas, estaciones, OCR parsing, etc.)
