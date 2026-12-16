import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  action?: { label: string; to: string };
}

export function Header({ title, subtitle, action }: HeaderProps) {
  return (
    <header className="from-primary-50 bg-gradient-to-b to-white py-12 md:py-16 lg:py-20 dark:from-dark-800 dark:to-dark-900">
      <div className="container-main">
        <div className="max-w-3xl">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-gray-900 md:text-5xl lg:text-6xl dark:text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mb-8 max-w-2xl text-lg text-gray-600 md:text-xl dark:text-gray-300">
              {subtitle}
            </p>
          )}
          {action && (
            <Link to={action.to} className="btn-primary group inline-flex items-center gap-2">
              {action.label}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
