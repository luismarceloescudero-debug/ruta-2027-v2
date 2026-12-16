'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/lib/store/useTheme';
import {
  MapPin,
  Map,
  Briefcase,
  Lightbulb,
  Wallet,
  Settings,
  Monitor,
  Sun,
  Moon,
  Plus,
} from 'lucide-react';
import clsx from 'clsx';

const TABS = [
  { href: '/', icon: MapPin, label: 'Planear', exact: true },
  { href: '/lugares', icon: Map, label: 'Lugares' },
  { href: '/viajes', icon: Briefcase, label: 'Viajes' },
  { href: '/tips', icon: Lightbulb, label: 'Tips' },
  { href: '/cuentas', icon: Wallet, label: 'Cuentas' },
] as const;

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'auto' ? '' : theme;
  }, [theme]);

  return (
    <div className="bg-paper text-ink flex min-h-screen flex-col">
      {/* HERO */}
      <header className="from-sky1 to-sky2 text-hero-ink relative overflow-hidden bg-gradient-to-b">
        <div
          className="bg-ruta absolute right-1/4 top-1/2 h-[54px] w-[54px] rounded-full opacity-90"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-[760px] px-4 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display flex items-center gap-3 text-[clamp(30px,8.5vw,46px)] font-extrabold tracking-tight">
              <span className="h-12.5 text-ink flex w-11 items-center justify-center rounded-[6px_6px_22px_22px] bg-white text-lg font-extrabold shadow-[inset_0_0_0_3px_theme(colors.ink),0_0_0_2px_white]">
                27
              </span>
              Ruta 2027
            </h1>
            <button
              onClick={() =>
                setTheme(theme === 'dark' ? 'light' : theme === 'light' ? 'auto' : 'dark')
              }
              className="text-hero-ink flex min-h-[44px] items-center gap-2 rounded-full bg-white/30 px-3 py-2 text-sm font-bold backdrop-blur-sm"
              aria-label={`Tema actual: ${theme}. Click para cambiar.`}
            >
              {theme === 'dark' ? (
                <Moon className="h-4 w-4" />
              ) : theme === 'light' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="text-hero-sub mt-2 max-w-[34ch] text-sm">
            Tus escapadas guardadas, listas para convertirse en viaje.
          </p>
          <div className="text-hero-sub mt-2 flex gap-5 text-sm">
            <div>
              <b className="font-display font-wide text-hero-ink block text-xl">0</b>lugares
            </div>
            <div>
              <b className="font-display font-wide text-hero-ink block text-xl">0</b>viajes
            </div>
          </div>
        </div>
        {/* Montañas SVG */}
        <svg
          className="absolute bottom-5 left-0 right-0 h-20 w-full"
          viewBox="0 0 400 92"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className="text-mt1"
            d="M0 70 L30 40 L52 56 L88 18 L118 50 L150 30 L178 52 L214 12 L246 46 L276 28 L306 54 L340 22 L372 48 L400 34 L400 92 L0 92Z"
          />
          <path
            className="text-snow"
            d="M88 18 L98 30 L92 29 L86 34 L80 27Z M214 12 L225 25 L218 24 L212 30 L205 22Z M340 22 L350 33 L343 32 L338 37 L332 30Z"
          />
          <path
            className="text-mt2"
            d="M0 80 L40 58 L70 72 L110 48 L146 70 L190 50 L228 74 L262 56 L300 76 L344 54 L400 70 L400 92 L0 92Z"
          />
          <path
            className="text-mt3"
            d="M0 92 L0 84 L60 74 L120 86 L180 76 L240 88 L300 78 L360 86 L400 80 L400 92Z"
          />
        </svg>
        <div className="bg-asfalto relative z-10 h-6">
          <div
            className="bg-ruta absolute inset-0 h-[4px]"
            style={{
              background:
                'repeating-linear-gradient(90deg, var(--ruta) 0 34px, transparent 34px 60px) center/100% 4px no-repeat',
            }}
            aria-hidden="true"
          />
        </div>
      </header>

      {/* MAIN */}
      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 pb-32"> {children} </main>

      {/* BOTTOM TABS / RAIL */}
      <nav
        className="bg-card border-line pb-safe fixed bottom-0 left-0 right-0 z-50 flex justify-center border-t md:bottom-auto md:left-auto md:right-0 md:top-0 md:w-24 md:flex-col md:items-stretch md:justify-start md:gap-1.5 md:border-r md:border-t-0 md:p-5"
        aria-label="Secciones"
      >
        {TABS.map(t => {
          const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={clsx(
                'flex items-center gap-2 rounded-xl px-2 py-2 transition-colors',
                active ? 'bg-ruta text-asfalto font-bold' : 'text-muted hover:bg-card2'
              )}
              aria-current={active ? 'page' : 'false'}
            >
              <t.icon className="h-5 w-5" strokeWidth={2} />
              <span className="hidden text-sm md:inline">{t.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* FAB */}
      <a
        href="/lugares/nuevo"
        className="bg-lake text-on-lake fixed bottom-20 right-4 z-50 hidden rounded-full px-5 py-3 font-bold shadow-[var(--shadow)] md:block"
      >
        Agregar
      </a>
    </div>
  );
}
