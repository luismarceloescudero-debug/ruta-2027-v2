export type Region =
  | 'Patagonia' | 'Cuyo' | 'Noroeste' | 'Centro' | 'Litoral'
  | 'Costa Atlántica' | 'Buenos Aires' | 'Chile' | 'Brasil'
  | 'Otro país' | 'A confirmar';

export type TipoLugar = 'alojamiento' | 'gastronomia' | 'naturaleza' | 'experiencia' | 'tip';
export type EstadoLugar = 'quiero' | 'reservado' | 'visitado';
export type Transporte = 'auto' | 'micro' | 'avion';
export type ModoPresupuesto = 'max' | 'aprox';
export type Moneda = 'ARS' | 'USD' | 'CLP' | 'BRL' | 'UYU';
export type NivelPresupuesto = 0 | 1 | 2; // Económico, Equilibrado, Confort

export interface Lugar {
  id: string;
  kind: 'place';
  createdAt: number;
  fuente: 'Claude' | 'Manual';
  nombre: string;
  localidad: string;
  provincia: string;
  region: Region;
  tipo: TipoLugar;
  estado: EstadoLugar;
  precio: string;          // texto original del reel
  precioFecha?: string;    // ISO date cuando se editó el precio
  nota: string;
  link: string;            // URL reel Instagram (ya sanitizada)
  confirmar: boolean;      // ubicación a confirmar
  contacto?: { mail?: string; wa?: string };
  fotos?: string[];        // asset IDs
  cuenta?: string;         // @cuenta Instagram
  coleccion?: string;      // nombre colección Instagram
  // runtime
  ll?: [number, number];   // coords cachadas
}

export interface Viaje {
  id: string;
  kind: 'trip';
  createdAt: number;
  nombre: string;
  desde: string;           // YYYY-MM-DD
  hasta: string;
  region: Region;
  presupuesto: string;     // texto original
  total?: string;          // calculado
  salida: string;          // ciudad de origen
  lugares: string[];       // IDs de Lugar
  checklist: { t: string; ok: boolean }[];
  alojamientos: Alojamiento[];
  ruta?: RutaCompleta;
  rutaInfo?: RutaInfo;
  detalle?: DetalleRuta;
  personas: number;
  destino: string;
  notaRuta: string;
  precios: { f: string; total: number; cur: Moneda; nota?: string }[];
  itinerario: string;
  gastos?: GastoReal[];
  kmReal?: number;
  gcal?: { id: string; link: string; at: number };
}

export interface Alojamiento {
  rol: 'Noche de paso ida' | 'Base' | 'Segunda base' | 'Noche de paso vuelta';
  nombre: string;
  localidad: string;
  noches: number;
  id?: string;             // Lugar.id si viene del catálogo
  precio_noche: number;    // ARS por noche (todo el grupo)
  lat?: number;
  lng?: number;
}

export interface PasoRuta {
  lugar: string;
  lat: number;
  lng: number;
  tipo: 'salida' | 'paso' | 'base' | 'llegada' | 'frontera';
  horas?: number;
  km?: number;
  frac?: number;           // 0..1 posición en la ruta
  kmAcum?: number;
}

export interface RutaCompleta {
  ida: PasoRuta[];
  vuelta: PasoRuta[];
}

export interface VarianteRuta {
  id: string;
  nombre: string;
  coords: [number, number][];
  sal?: string;            // paso ida Chile
  ent?: string;            // paso vuelta Chile
  key?: string;
}

export interface RutaInfo {
  calc: '' | 'cargando' | '';
  error: string;
  real: boolean;
  noEntra: boolean;
  nochesBase: { antes: number; ahora: number } | null;
  hmax: number;
  nombresAprox: boolean;
  ida: { km: number; horas: number; noches: number };
  vuelta: { km: number; horas: number; noches: number };
}

export interface DetalleRuta {
  puntos: { id: string; lat: number; lng: number }[];
  servicios: {
    tramo: string;
    horas: number;
    combustible: string[];
    paradores: string[];
    gomerias: string[];
    aviso: string;
  }[];
  consejos: string;
}

export interface GastoReal {
  id: string;              // g_...
  rubro: 'nafta' | 'peajes' | 'alojamiento' | 'comida' | 'actividades' | 'otros';
  comercio: string;
  monto: number;
  moneda: Moneda;
  fecha: string;           // YYYY-MM-DD
  nota: string;
  litros?: number;
  precioLitro?: number;
  dudoso?: boolean;
}

// ---- Configuración de costos (editable en UI) ----
export interface ParametrosCostos {
  nafta: number;
  consumoRuta: number;
  consumoCiudad: number;
  tanque: number;
  frontera: number;
  usd: number;
  clp: number;
  brl: number;
  uyu: number;
  comAR: number;
  comCL: number;
  comOT: number;
  aloj0: number;
  aloj1: number;
  aloj2: number;
  micro: number;
  avionFijo: number;
  avionKm: number;
}

// ---- Resultado de evaluación de destinos ----
export interface DestinoEvaluado {
  c: [number, number];           // coords base
  nombre: string;
  pais: string;
  km: number;
  horas: number;
  paso: string;
  inv: boolean;                  // invierno en paso
  diasDest: number;
  nochesDest: number;
  nochesPaso: number;
  trasl: number;
  front: number;
  alojT: number;
  pNoche: number;
  fuente: 'reel' | 'defecto';
  com: number;
  total: number;
  filas: FilaCosto[];
  rango: { min: number; prob: number; max: number };
  veredicto: 'entra' | 'tal_vez' | 'se_pasa' | null;
  confianza: 'verde' | 'amarillo' | 'rojo';
  cerca: number;
  ok: boolean;
  entra: boolean;
  porDia: number;
  valor: number;
  D: number;
}

export interface FilaCosto {
  grupo: string;
  rubro: string;
  cant: number;
  unidad: string;
  precio: number;
  origen: 'supuesto' | 'oficial' | 'web' | 'guardado' | 'ia' | 'cotizacion' | 'manual';
  fecha: string;
  centavos: number;
  sem?: 'verde' | 'amarillo' | 'rojo';
  url?: string;
  dom?: string;
  ajustado?: boolean;
  original?: number;
  fechaOriginal?: string;
}

// ---- Recomendaciones \"Para tus fechas\" ----
export interface RecomendacionDestino {
  clave: string;
  nombre: string;
  loc: string;
  prov: string;
  pais: string;
  km: number | null;
  coord: [number, number] | null;
  nQuiero: number;
  costo: number | null;
  rango: { min: number; prob: number; max: number } | null;
  veredicto: 'entra' | 'tal_vez' | 'se_pasa' | null;
  trasl: number;
  com: number;
  filas: FilaCosto[];
  litros: number;
  tanques: number;
  autonomiaKm: number;
  sinPeajes: boolean;
  peajeKey: string;
  confianza: 'verde' | 'amarillo' | 'rojo';
  parcial: boolean;
  sinTrasl: boolean;
  pasa: number;
  entra: boolean | null;
  precio: { ars: number; noche: number; ts: number; tipo: 'cotizacion' | 'guardado' | 'web' | 'ia'; dom: string; url: string; ajustado?: boolean; original?: number; fechaOriginal?: string } | null;
  motivos: string[];
  chips: string[];
  puntaje: number;
  lugares: { id: string; nombre: string; tipo: string; localidad: string; precio: string }[];
}
