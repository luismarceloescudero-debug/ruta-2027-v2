// Worker simulado con el contrato de ruta-2027/worker/datos.js y sesion.js (solo lo que usa la v2).
// Nunca se habla con la base real: los tests reemplazan fetch por esto.
type Doc = { id: string; [k: string]: unknown };
const claveValida = (c: string) => /^[A-Z2-7]{26}$/.test(c);

export function workerFalso() {
  const base = new Map<string, Map<string, Doc>>(); // código -> (id -> doc)
  const pedidos: { metodo: string; ruta: string; headers: Record<string, string> }[] = [];
  const json = (cuerpo: unknown, status = 200) =>
    new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } });

  async function fetchFalso(entrada: RequestInfo | URL, init: RequestInit = {}) {
    const ruta = String(entrada);
    const metodo = (init.method || 'GET').toUpperCase();
    const headers = Object.fromEntries(Object.entries((init.headers as Record<string, string>) || {}));
    pedidos.push({ metodo, ruta, headers });
    const c = (headers.authorization || '').replace(/^Clave\s+/i, '');
    const u = claveValida(c) ? c : null;
    if (ruta === '/api/estado') return json(u ? { ia: false, id: 'hash-' + u.slice(0, 4) } : { ia: false });
    if (!u) return json({ code: 'sin_clave' }, 401);
    const m = ruta.match(/^\/api\/datos(?:\/([^/]{1,80}))?$/);
    if (!m) return json({ code: 'no_encontrado' }, 404);
    const docs = base.get(u) || new Map<string, Doc>();
    base.set(u, docs);
    if (metodo === 'GET' && !m[1]) return json({ docs: [...docs.values()] });
    const id = decodeURIComponent(m[1] || '');
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return json({ code: 'invalido' }, 400);
    if (metodo === 'PUT') {
      let d: Doc;
      try {
        d = JSON.parse(String(init.body));
      } catch {
        return json({ code: 'invalido' }, 400);
      }
      if (!d || typeof d !== 'object' || d.id !== id) return json({ code: 'invalido' }, 400);
      docs.set(id, d);
      return json({ ok: true });
    }
    if (metodo === 'DELETE') {
      docs.delete(id);
      return json({ ok: true });
    }
    return json({ code: 'no_encontrado' }, 404);
  }

  return { fetch: fetchFalso, base, pedidos };
}
