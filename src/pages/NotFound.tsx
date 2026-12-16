import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section>
      <h1>Página no encontrada</h1>
      <div className="empty">
        <strong>Esta dirección no existe.</strong>
        <Link className="btn" to="/planear">
          Volver a Planear
        </Link>
      </div>
    </section>
  );
}
