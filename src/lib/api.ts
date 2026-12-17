// Hablar con el Worker de la v1 (/api/...), igual que apiFetch de ruta-2027/index.html (c960582).
// En Vercel y en `npm run dev` las rutas relativas se reenvían al Worker: mismo sitio, sin CORS ni claves en el código.
export const CLAVE_K = 'ruta2027_clave';
export type ErrorApi = { code: string };

export const claveGuardada = (): string => {
  try {
    return localStorage.getItem(CLAVE_K) || '';
  } catch {
    return '';
  }
};
export const normalizarClave = (c: unknown) =>
  String(c || '')
    .toUpperCase()
    .replace(/[^A-Z2-7]/g, '');
export const claveValida = (c: string) => /^[A-Z2-7]{26}$/.test(c);
export const nuevaClave = () => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  return [...crypto.getRandomValues(new Uint8Array(26))].map(x => A[x & 31]).join('');
};

// Corta el pedido a los 30 s (170 s la IA). Sin AbortSignal.timeout (iOS 15) sigue sin límite, como la v1.
function limite(ruta: string) {
  const ms = ruta === '/api/ia' ? 170000 : 30000;
  return typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(ms) : undefined;
}

// Detalle del último 429 de tope diario (cuál tope, cuántos por día, cuándo se renueva), como ULT_TOPE de la v1.
let ultTope: { tope: string; limite?: number; renueva?: string } | null = null;
export const topeDiario = () => ultTope;

export async function apiFetch<T = unknown>(
  m: string,
  ruta: string,
  body?: unknown,
  clave?: string
): Promise<T> {
  const k = clave || claveGuardada();
  const r = await fetch(ruta, {
    method: m,
    credentials: 'same-origin',
    signal: limite(ruta),
    headers: {
      ...(k ? { authorization: 'Clave ' + k } : {}),
      'x-r27': '1',
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).catch((e: { name?: string }) => {
    throw {
      code: e && (e.name === 'TimeoutError' || e.name === 'AbortError') ? 'timeout' : 'network',
    } satisfies ErrorApi;
  });
  let j: (T & { code?: string }) | null = null;
  try {
    j = await r.json();
  } catch {
    /* un 200 que no es JSON (portal cautivo) cuenta como error de red */
  }
  const jt = j as { code?: string; tope?: string; limite?: number; renueva?: string } | null;
  // un 429 sin detalle (login) no hereda el de otro tope
  if (jt && jt.code === 'tope_diario') ultTope = jt.tope ? { tope: jt.tope, limite: jt.limite, renueva: jt.renueva } : null;
  if (!r.ok || j === null) throw { code: (j && j.code) || 'network' } satisfies ErrorApi;
  return j;
}
