// EL único safeUrl de la app (regla de seguridad de la v1): todo link armado con datos pasa por acá.
// Copiado de ruta-2027/index.html (c960582): solo https con dominio; el resto devuelve "".
export const safeUrl = (v: unknown): string => {
  let t = String(v ?? '').trim();
  if (!t) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t.replace(/^\/+/, '');
  try {
    const u = new URL(t);
    return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : '';
  } catch {
    return '';
  }
};
