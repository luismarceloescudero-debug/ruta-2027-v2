// La instancia única de rutas de la app (S.mapa y la cola de Nominatim de la v1), con la red real.
import { apiFetch, claveGuardada } from '../api';
import { crearRutas } from './ruta';

export const rutas = crearRutas({
  fetch: (...a) => fetch(...a),
  haySesion: () => !!claveGuardada(),
  apiFetch: (m, r, b) => apiFetch(m, r, b),
  storage: typeof localStorage !== 'undefined' ? localStorage : null,
});
