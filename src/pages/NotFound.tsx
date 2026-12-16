import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Home, RotateCcw } from 'lucide-react';

export function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="text-center">
        <h1
          className="dark:text-primary-400/20 mb-4 text-9xl font-bold text-primary-600/20"
          aria-hidden="true"
        >
          404
        </h1>
        <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl dark:text-white">
          Página no encontrada
        </h2>
        <p className="mx-auto mb-8 max-w-md text-lg text-gray-600 dark:text-gray-400">
          Lo sentimos, la página que buscas no existe o ha sido movida.
        </p>
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button asChild>
            <Link to="/">
              <Home className="mr-2 h-4 w-4" aria-hidden="true" /> Volver al Inicio
            </Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/about">
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" /> Ver Proyectos
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
