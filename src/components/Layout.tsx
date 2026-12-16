import { Outlet, Link, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') return document.documentElement.classList.contains('dark');
    return false;
  });
  const location = useLocation();
  const navLinks = [
    { to: '/', label: 'Inicio' },
    { to: '/about', label: 'Sobre Nosotros' },
    { to: '/contact', label: 'Contacto' },
  ];

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/80 backdrop-blur-sm dark:border-dark-700 dark:bg-dark-900/80">
        <nav className="container-main" aria-label="Navegación principal">
          <div className="flex h-16 items-center justify-between">
            <Link
              to="/"
              className="flex items-center gap-2 text-xl font-bold text-primary-600 dark:text-primary-500"
              aria-label="Ruta 2027 Inicio"
            >
              <svg
                className="h-8 w-8"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M16 2L4 8v16l12 6 12-6V8L16 2z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 14V26M10 18h12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span>Ruta 2027</span>
            </Link>

            <div className="hidden md:flex md:items-center md:gap-6">
              {navLinks.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`dark:hover:text-primary-400 relative px-3 py-2 text-sm font-medium transition-colors hover:text-primary-600 ${location.pathname === link.to ? 'dark:text-primary-400 text-primary-600' : 'text-gray-700 dark:text-gray-300'}`}
                >
                  {link.label}
                  {location.pathname === link.to && (
                    <span
                      className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary-600"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              ))}
              <button
                onClick={() => setDark(!dark)}
                className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-dark-800"
                aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <button
                onClick={() => setDark(!dark)}
                className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-dark-800"
                aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-dark-800"
                aria-expanded={mobileOpen}
                aria-controls="mobile-menu"
                aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              >
                {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div
              id="mobile-menu"
              className="animate-slide-down border-t border-gray-200 py-4 md:hidden dark:border-dark-700"
            >
              <div className="flex flex-col gap-2">
                {navLinks.map(link => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`rounded-lg px-3 py-2 text-base font-medium transition-colors ${location.pathname === link.to ? 'bg-primary-50 dark:bg-primary-900/20 dark:text-primary-400 text-primary-600' : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-dark-800'}`}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </nav>
      </header>

      <main className="flex-1" id="main-content">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white dark:border-dark-700 dark:bg-dark-900">
        <div className="container-main py-8">
          <div className="flex flex-col items-center justify-between gap-4 text-sm text-gray-500 md:flex-row dark:text-gray-400">
            <p>&copy; {new Date().getFullYear()} Ruta 2027. Todos los derechos reservados.</p>
            <div className="flex items-center gap-4">
              <a
                href="#"
                className="dark:hover:text-primary-400 transition-colors hover:text-primary-600"
              >
                Política de Privacidad
              </a>
              <a
                href="#"
                className="dark:hover:text-primary-400 transition-colors hover:text-primary-600"
              >
                Términos de Uso
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
