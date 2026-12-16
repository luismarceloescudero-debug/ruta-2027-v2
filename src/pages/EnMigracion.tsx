// Página provisoria de cada sección hasta que su fase la migre (docs/plan-migracion.md).
export function EnMigracion({ titulo, fase }: { titulo: string; fase: string }) {
  return (
    <section>
      <h1>{titulo}</h1>
      <div className="empty">
        <strong>En migración: fase {fase}</strong>
        Mientras tanto, usá la app de siempre:{' '}
        <a href="https://ruta-2027.mescudero.workers.dev">ruta-2027.mescudero.workers.dev</a>
      </div>
    </section>
  );
}
