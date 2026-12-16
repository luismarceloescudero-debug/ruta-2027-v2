export function capasMapa(d: any): {
    lineas: {
        id: string;
        nombre: string;
        color: string;
        dash: string;
        pts: number[][];
    }[];
    paradas: any;
    alojs: any;
    estaciones: {
        lat: number;
        lng: number;
        nombre: string;
        km: number;
        dist: number;
    }[];
    huecos: any[];
    resumenEstaciones: string;
    atribucion: string;
};
export const MAPA_ATRIB: "© colaboradores de OpenStreetMap (openstreetmap.org/copyright)";
export namespace MAPA_COL {
    let ida: string;
    let vuelta: string;
}
export function estacionesCerca(geom: any, estaciones: any, kmMax: any): {
    lat: number;
    lng: number;
    nombre: string;
    km: number;
    dist: number;
}[];
export function huecosSinEstacion(geom: any, cercanas: any, maxKm: any): {
    kmDesde: number;
    kmHasta: number;
    km: number;
    desde: any[];
    hasta: any[];
}[];
export const ESTACIONES_ATRIB: "Estaciones según OpenStreetMap (© colaboradores, licencia ODbL): pueden estar cerradas o desactualizadas; revisá antes de confiar.";
export function estLlOk(p: any): boolean;
export function estKmAcum(geom: any): {
    g: number[][];
    c: number[];
};
export function xmlEsc(s: any): string;
export function coordOk(v: any, m: any): boolean;
export function ptRuta(p: any): boolean;
export function c6(v: any): string;
export function gpxViaje(v: any): string;
export function urlTramo(ps: any): string[];
export function nombreArchivoGpx(n: any): string;
export function leerBuild(html: any): string;
export function versionTxt(b: any): string;
export const CONSULTA_TOPE_DIA: 10;
export const MAIL_RE: RegExp;
export const MESES_TXT: string[];
export function consultasDe(cs: any, lugar: any): any[];
export function diasEntre(d: any, h: any): number;
export function isoOk(s: any): boolean;
export function limpiaLinea(s: any): string;
export function rangoFechasTxt(d: any, h: any): string;
export function armarConsulta(lugar: any, plan: any, firma: any): {
    asunto: string;
    texto: string;
    mail: string;
    wa: string;
};
export function puedeConsultar(cs: any, lugar: any, canal: any, hoy: any): {
    ok: boolean;
    motivo: string;
};
export function contactoValido(mail: any, wa: any): {
    mail: string;
    wa: string;
};
export function anotarConsulta(cs: any, lugar: any, canal: any, hoy: any): any[];
export function sinRespuesta(cs: any, lugar: any, hoy: any): boolean;
export function cotizacionValida(c: any): {
    tipo: string;
    v: number;
    cur: any;
    desde: any;
    hasta: any;
    fecha: any;
    canal: string;
};
export function precioCotizado(p: any, r: any, pers: any, fechas: any): {
    p: any;
    v: any;
    orig: any;
    aj: boolean;
    fp: any;
    ts: number;
    cot: boolean;
};
export const FINDES: string[][];
export function parse(s: any): Date;
export function nights(a: any, b: any): number;
export namespace PRM_DEF {
    let nafta: number;
    let consumoRuta: number;
    let consumoCiudad: number;
    let tanque: number;
    let frontera: number;
    let usd: number;
    let clp: number;
    let brl: number;
    let uyu: number;
    let comAR: number;
    let comCL: number;
    let comOT: number;
    let aloj0: number;
    let aloj1: number;
    let aloj2: number;
    let micro: number;
    let avionFijo: number;
    let avionKm: number;
}
export function prmDe(plan: any): any;
export function hav(a: any, b: any): number;
export const PASOS: (string | number)[][];
export function ruta(o: any, d: any, cruzaCL: any): {
    km: number;
    paso: string;
};
export function aARS(v: any, cur: any, r: any): any;
export function leerMonto(s: any): number;
export const PRECIO_PERSONA: RegExp;
export function precioNoche(p: any, r: any, pers: any): number;
export function aMoneda(v: any, de: any, a: any, r: any): any;
export const PRM_FECHA: "2026-11-12";
export function COSTO_KM(r: any): number;
export function litrosViaje(km: any, n: any, r: any): number;
export function cent(x: any): number;
export const DIA_MS: 86400000;
export function fechaMs(f: any): number;
export function semaforo(origen: any, fecha: any, hoy: any, ajustado: any): "verde" | "amarillo" | "rojo";
export function peajeDe(plan: any, k: any): any;
export const INCERT: {
    nafta: {
        supuesto: number;
        oficial: number;
        web: number;
    };
    peajes: {
        manual: number;
    };
    "cruce de frontera": {
        supuesto: number;
    };
    micro: {
        supuesto: number;
    };
    avion: {
        supuesto: number;
    };
    alojamiento: {
        cotizacion: number;
        web: number;
        guardado: number;
        ia: number;
        supuesto: number;
    };
    "noches de paso": {
        supuesto: number;
    };
    comida: {
        supuesto: number;
    };
    actividades: {
        guardado: number;
        web: number;
        supuesto: number;
    };
};
export function incertFila(f: any): any;
export function rangoDeFilas(filas: any): {
    min: number;
    prob: number;
    max: number;
};
export function veredictoDe(r: any, tope: any): "entra" | "tal_vez" | "se_pasa";
export function topeDe(plan: any, montoARS: any): any;
export function peorSem(a: any): "verde" | "amarillo" | "rojo";
export function ipcFactor(ref: any, mes: any): number;
export function conPrecioFecha(prev: any, precio: any, hoy: any): any;
export function precioGuardado(p: any, r: any, pers: any, ref: any): {
    p: any;
    v: number;
    orig: number;
    aj: boolean;
    fp: any;
    ts: number;
};
export function costoViaje(plan: any, d: any, r: any): {
    filas: any[];
    centavos: any;
    total: number;
    por: {};
    sinTraslado: boolean;
    litros: number;
    tanques: number;
    autonomiaKm: number;
    sinPeajes: boolean;
};
export const PASOS_URL: "https://www.argentina.gob.ar/jefatura/comision-nacional-de-fronteras/alertas-de-pasos-internacionales";
export function pasosEnRuta(pts: any): any[];
export function mesesDe(desde: any, hasta: any): Set<any>;
export function alertas(o: any): string[][];
export function alertasRuta(o: any, desde: any, hasta: any): string[][];
export function norm(s: any): string;
export function totFilas(cs: any, def: any): any;
export function okPt(x: any): boolean;
export function enc(s: any): string;
export const PAIS_RE: RegExp;
export function lugarQ(t: any): string;
export function viaChile(o: any, d: any): {
    sal: never;
    ent: never;
};
export function pasosChile(o: any, d: any): {
    sal: (string | number)[];
    ent: (string | number)[];
};
export function varianteChile(o: any, d: any, sal: any, ent: any): {
    id: string;
    nombre: string;
    coords: any[];
    sal: any;
    ent: any;
    key: string;
};
export function variantesRuta(pts: any): {
    id: string;
    nombre: string;
    coords: any;
}[];
export function kmTramo(a: any, b: any): number;
export function puntoEnFrac(geom: any, frac: any): any[];
export function nochesEnRuta(horas: any, hmax: any): number[];
export function nochesLinea(t: any): number;
export function esPasoAl(a: any): boolean;
export function idxBase(al: any): any;
export function kmCreible(a: any, b: any, k: any): number;
export function hTramo(km: any, h: any): number;
export function ajusteViaje(o: any, vIda: any, vVuelta: any, P: any, r: any, real: any): {
    ida: {
        paradas: any;
        km: any;
        horas: any;
        noches: any;
        kmBase: any;
        horasBase: any;
    };
    vuelta: {
        paradas: any;
        km: any;
        horas: any;
        noches: any;
        kmBase: any;
        horasBase: any;
    };
    costos: any;
    total: any;
    real: boolean;
    nochesBase: {
        antes: number;
        ahora: number;
    };
    noEntra: boolean;
    hmax: number;
    pPaso: any;
};
export function sanearDetalle(d: any): {
    puntos: any;
    servicios: any;
    consejos: string;
};
