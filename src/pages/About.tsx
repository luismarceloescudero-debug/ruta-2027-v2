import { Header } from '@/components/Header';
import { Card } from '@/components/Card';
import { Code, Database, Server, GitBranch, TestTube, Layers } from 'lucide-react';

const techDetails = [
  {
    icon: Code,
    title: 'React 18 + TypeScript',
    desc: 'Concurrent features, Suspense, Strict Mode. TS strict mode activado.',
  },
  {
    icon: Layers,
    title: 'Vite 5',
    desc: 'Dev server instantáneo, HMR rápido, build optimizado con Rollup.',
  },
  {
    icon: Server,
    title: 'Tailwind CSS 3.4',
    desc: 'Utility-first, JIT engine, dark mode nativo, plugins oficiales.',
  },
  {
    icon: GitBranch,
    title: 'React Router v6',
    desc: 'Data APIs, loaders/actions, lazy loading, type-safe routes.',
  },
  {
    icon: TestTube,
    title: 'Testing Ready',
    desc: 'Config preparado para Vitest + React Testing Library + Playwright.',
  },
  {
    icon: Database,
    title: 'State Management',
    desc: 'Zustand/Context hooks listos. TanStack Query integrado opcional.',
  },
];

const principles = [
  'Type Safety First: `strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.',
  'Accesibilidad (a11y): Semántica HTML, ARIA, focus visible, contraste AA, teclado.',
  'Performance: Code splitting por ruta, tree shaking, assets optimizados, prefetch.',
  'Developer Experience: Hot reload, error overlay, auto-imports, path aliases (@/).',
  'Calidad de Código: ESLint flat config, Prettier, Husky pre-commit, lint-staged.',
  'Seguridad: CSP ready, dependencias auditadas, headers seguros en build.',
];

export function About() {
  return (
    <div>
      <Header
        title="Arquitectura y Decisiones"
        subtitle="Cada herramienta y configuración tiene una razón de ser. Aquí documentamos el porqué."
      />

      <section className="bg-white py-16 md:py-24 dark:bg-dark-900" aria-labelledby="stack-heading">
        <div className="container-main">
          <h2
            id="stack-heading"
            className="mb-12 text-center text-3xl font-bold text-gray-900 md:text-4xl dark:text-white"
          >
            Stack Detallado
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {techDetails.map((tech, i) => (
              <Card key={i} hover padding="lg" className="flex h-full flex-col">
                <div className="bg-primary-100 dark:bg-primary-900/30 dark:text-primary-400 mb-4 flex h-10 w-10 items-center justify-center rounded-lg text-primary-600">
                  <tech.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                  {tech.title}
                </h3>
                <p className="flex-1 text-gray-600 dark:text-gray-300">{tech.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section
        className="bg-gray-50 py-16 md:py-24 dark:bg-dark-800"
        aria-labelledby="principles-heading"
      >
        <div className="container-main">
          <h2
            id="principles-heading"
            className="mb-12 text-center text-3xl font-bold text-gray-900 md:text-4xl dark:text-white"
          >
            Principios de Ingeniería
          </h2>
          <div className="mx-auto max-w-3xl space-y-4">
            {principles.map((p, i) => (
              <Card key={i} padding="md" className="flex items-start gap-4">
                <span className="bg-primary-100 dark:bg-primary-900/30 dark:text-primary-400 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full font-mono text-sm text-primary-600">
                  {i + 1}
                </span>
                <p className="pt-1 text-gray-700 dark:text-gray-300">{p}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section
        className="bg-white py-16 md:py-24 dark:bg-dark-900"
        aria-labelledby="structure-heading"
      >
        <div className="container-main">
          <h2
            id="structure-heading"
            className="mb-12 text-center text-3xl font-bold text-gray-900 md:text-4xl dark:text-white"
          >
            Estructura de Carpetas
          </h2>
          <pre className="mx-auto max-w-3xl overflow-x-auto rounded-xl bg-dark-900 p-6 font-mono text-sm text-gray-100">
            <code>{`src/
├── components/       # Componentes UI reutilizables (Button, Card, Layout)
├── pages/            # Páginas a nivel de ruta (Home, About, Contact)
├── hooks/            # Custom hooks (useTheme, useMediaQuery, etc.)
├── utils/            # Utilidades puras (formatters, validators, cn)
├── types/            # Tipos globales y declarations
├── styles/           # CSS global, tailwind layers
├── assets/           # Imágenes, fuentes, iconos estáticos
├── App.tsx           # Definición de rutas
├── main.tsx          # Entry point
└── vite-env.d.ts     # Tipos de Vite (import.meta.env, etc.)`}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
