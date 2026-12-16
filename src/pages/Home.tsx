import { Header } from '@/components/Header';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { ArrowRight, CheckCircle, Zap, Shield, Users, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  {
    icon: Zap,
    title: 'Rendimiento Extremo',
    desc: 'Construido sobre Vite 5 y React 18 para velocidad de desarrollo y build instantáneos.',
  },
  {
    icon: Shield,
    title: 'TypeScript Estricto',
    desc: 'Configuración estricta por defecto. Cero `any`, cero errores en build.',
  },
  {
    icon: Users,
    title: 'DX Optimizada',
    desc: 'ESLint, Prettier, Husky y Tailwind configurados para productividad máxima.',
  },
  {
    icon: Globe,
    title: 'Listo para Producción',
    desc: 'Build optimizado, code splitting, tree shaking y assets hasheados automáticamente.',
  },
];

const stats = [
  { value: '99+', label: 'Lighthouse Score' },
  { value: '<1s', label: 'TTI Promedio' },
  { value: '100%', label: 'Type Safety' },
  { value: '0', label: 'Dependencias Vulnerables' },
];

export function Home() {
  return (
    <div>
      <Header
        title="Ruta 2027 v2"
        subtitle="Stack moderno, tipado y opinado para construir aplicaciones React escalables, accesibles y mantenibles desde el día uno."
        action={{ label: 'Ver Documentación', to: '/about' }}
      />

      <section className="bg-white py-16 md:py-24 dark:bg-dark-900" aria-labelledby="stats-heading">
        <div className="container-main">
          <h2 id="stats-heading" className="sr-only">
            Estadísticas del Proyecto
          </h2>
          <div className="grid grid-cols-2 gap-8 text-center md:grid-cols-4 md:gap-12">
            {stats.map((stat, i) => (
              <div key={i} className="space-y-2">
                <div className="dark:text-primary-400 text-3xl font-bold text-primary-600 md:text-4xl lg:text-5xl">
                  {stat.value}
                </div>
                <div className="font-medium text-gray-600 dark:text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="bg-gray-50 py-16 md:py-24 dark:bg-dark-800"
        aria-labelledby="features-heading"
      >
        <div className="container-main">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2
              id="features-heading"
              className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl dark:text-white"
            >
              Características Principales
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300">
              Todo lo que necesitas para empezar a construir sin configurar nada.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, i) => (
              <Card key={i} hover padding="lg" className="flex h-full flex-col">
                <div className="bg-primary-100 dark:bg-primary-900/30 dark:text-primary-400 mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-primary-600">
                  <feature.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                  {feature.title}
                </h3>
                <p className="flex-1 text-gray-600 dark:text-gray-300">{feature.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 md:py-24 dark:bg-dark-900" aria-labelledby="tech-heading">
        <div className="container-main text-center">
          <h2
            id="tech-heading"
            className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl dark:text-white"
          >
            Stack Tecnológico
          </h2>
          <p className="mx-auto mb-12 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
            Herramientas de primera clase elegidas por la comunidad y probadas en producción.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm font-medium text-gray-400 md:gap-6 dark:text-gray-500">
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              React 18
            </span>
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              TypeScript 5
            </span>
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              Vite 5
            </span>
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              Tailwind CSS
            </span>
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              React Router 6
            </span>
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              ESLint 9
            </span>
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              Prettier 3
            </span>
            <span className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 dark:border-dark-700 dark:bg-dark-800">
              Husky 9
            </span>
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-16 md:py-24 dark:bg-dark-800" aria-labelledby="cta-heading">
        <div className="container-main text-center">
          <h2
            id="cta-heading"
            className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl dark:text-white"
          >
            ¿Listo para empezar?
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
            Clona el repo, instala dependencias y ejecuta{' '}
            <code className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-sm dark:bg-dark-700">
              npm run dev
            </code>
            .
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link to="/contact">Contactar Equipo</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link to="/about">Saber Más →</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
