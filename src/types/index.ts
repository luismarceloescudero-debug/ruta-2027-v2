export type Tipo = 'alojamiento' | 'gastronomia' | 'naturaleza' | 'experiencia' | 'tip';
export type Estado = 'quiero' | 'reservado' | 'visitado';
export type Transporte = 'auto' | 'micro' | 'avion';
export type ModoPresupuesto = 'max' | 'aprox';
export type Moneda = 'ARS' | 'USD' | 'CLP' | 'BRL' | 'UYU';
export type Region =
  | 'Patagonia'
  | 'Cuyo'
  | 'Noroeste'
  | 'Centro'
  | 'Litoral'
  | 'Costa Atlántica'
  | 'Buenos Aires'
  | 'Chile'
  | 'Brasil'
  | 'Otro país'
  | 'A confirmar';

export interface Place {
  id: string;
  kind: 'place';
  createdAt: number;
  fuente: 'Claude' | 'Manual' | 'Import';
  nombre: string;
  localidad: string;
  provincia: string;
  region: Region;
  tipo: Tipo;
  estado: Estado;
  precio: string;
  nota: string;
  link: string;
  confirmar: boolean;
  cuenta?: string;
  coleccion?: string;
  fotos?: string[];
  lat?: number;
  lng?: number;
  precioFecha?: string;
  contacto?: { mail?: string; wa?: string };
}
export interface Trip {
  id: string;
  kind: 'trip';
  createdAt: number;
  nombre: string;
  desde: string;
  hasta: string;
  region: string;
  presupuesto: string;
  total?: string;
  salida: string;
  nivel: number;
  lugares: string[];
  alojamientos: Alojamiento[];
  ruta?: Ruta;
  rutaInfo?: RutaInfo;
  detalle?: DetalleRuta;
  checklist: CheckItem[];
  persona?: number;
  itinerario?: string;
  precios?: PrecioHist[];
  notaRuta?: string;
  destino?: string;
  kmReal?: number;
  gastos?: Gasto[];
}
export interface Alojamiento {
  rol: string;
  nombre: string;
  localidad: string;
  noches: number;
  precio_noche: number;
  id?: string;
  lat?: number;
  lng?: number;
}
export interface Ruta {
  ida: Parada[];
  vuelta: Parada[];
}
export interface Parada {
  lugar: string;
  lat: number;
  lng: number;
  tipo: 'salida' | 'paso' | 'base' | 'llegada' | 'frontera';
  horas?: number;
  km?: number;
}
export interface RutaInfo {
  calc: string;
  real: boolean;
  error?: string;
  noEntra?: boolean;
  nochesBase?: { antes: number; ahora: number };
  hmax: number;
  nombresAprox: boolean;
  ida: { km: number; horas: number; noches: number };
  vuelta: { km: number; horas: number; noches: number };
}
export interface DetalleRuta {
  puntos: { id: string; lat: number; lng: number }[];
  servicios: ServicioTramo[];
  consejos: string;
}
export interface ServicioTramo {
  tramo: string;
  horas: number;
  combustible: string[];
  paradores: string[];
  gomerias: string[];
  aviso: string;
}
export interface CheckItem {
  t: string;
  ok: boolean;
}
export interface PrecioHist {
  f: string;
  total: number;
  cur: string;
  nota?: string;
}
export interface Gasto {
  id: string;
  rubro: 'nafta' | 'peajes' | 'alojamiento' | 'comida' | 'actividades' | 'otros';
  comercio: string;
  monto: number;
  moneda: Moneda;
  fecha: string;
  nota?: string;
  litros?: number;
  precioLitro?: number;
  dudoso?: boolean;
}
export interface PlanState {
  excl: string[];
  lv: boolean[];
  lvErr: string[];
  monto: string;
  moneda: Moneda;
  modo: ModoPresupuesto;
  transporte: Transporte;
  horas: number;
  personas: number;
  paises: string[];
  zonas: string[];
  subzonas: string[];
  foco: string | null;
  prm: Record<string, number> | null;
  destino: string;
  salida: string;
  desde: string;
  hasta: string;
  mes: number;
  ops: OpcionPresupuesto[] | null;
  nivel: number;
  loading: boolean;
  err: string;
  avoid: string[][];
}
export interface OpcionPresupuesto {
  titulo: string;
  destino: string;
  fechas: string;
  resumen: string;
  notaRuta?: string;
  lugares: string[];
  costos: { concepto: string; monto: number }[];
  total: number;
  moneda: Moneda;
  entra: boolean;
  alojamientos: Alojamiento[];
  ruta: Ruta;
  detalle?: DetalleRuta;
  itinerario?: string;
  reservas: string[];
  ahorro?: string;
  _t?: number;
  _ia?: any;
  rutaSel?: {
    ida: string;
    vuelta: string;
    idaPasos?: { sal: string; ent: string };
    vueltaPasos?: { sal: string; ent: string };
  };
  rutaAplic?: string;
  rutaInfo?: RutaInfo;
}
export interface GeoEntry {
  lat: number | null;
  lng: number | null;
  pais: string;
  tipo: 'loc' | 'prov' | 'x';
}
export interface GeoMap {
  [key: string]: GeoEntry;
}
export interface RecVivo {
  ars: number;
  persona: boolean;
  ts: number;
  dom: string;
  url: string;
  ia: boolean;
}
export interface RecState {
  vivos: Record<string, RecVivo>;
  uso: { d: string; n: number };
  intentos: Record<string, number>;
  cargando: boolean;
  msg: string;
  ult: any;
  autoHecho: boolean;
}
