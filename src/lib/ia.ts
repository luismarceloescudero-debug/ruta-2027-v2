// IA por el Worker de la v1 (/api/ia), como el `sample` de fueraDeClaude() en ruta-2027/index.html (c960582).
import { apiFetch, claveGuardada, type ErrorApi } from './api';

const conReintento = async <T>(fn: () => Promise<T>, espera = 1500, max = 2): Promise<T> => {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const c = (e as ErrorApi)?.code;
      if (i >= max || !['ia_error', 'invalid_json', 'network', 'rate_limited'].includes(c)) throw e;
      await new Promise(r => setTimeout(r, espera * (i + 1)));
    }
  }
};

const leer = (f: File) =>
  new Promise<{ type: string; data: string }>((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok({ type: f.type, data: String(r.result).split(',')[1] });
    r.onerror = mal;
    r.readAsDataURL(f);
  });

export const MAX_CAPTURAS = 5;

export async function iaJson(prompt: string, o: { images?: File[]; reintentos?: number } = {}): Promise<unknown> {
  const images = o.images ? await Promise.all([...o.images].slice(0, MAX_CAPTURAS).map(leer)) : [];
  const r = await conReintento(
    () => apiFetch<{ result: unknown }>('POST', '/api/ia', { prompt, images }),
    1500,
    Number.isInteger(o.reintentos) ? (o.reintentos as number) : 2
  );
  return r.result;
}

// Hay IA si hay código y el Worker dice que está activa para él (sample de la v1).
export async function iaDisponible(): Promise<boolean> {
  if (!claveGuardada()) return false;
  try {
    return !!(await apiFetch<{ ia?: boolean }>('GET', '/api/estado')).ia;
  } catch {
    return false;
  }
}
