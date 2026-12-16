import { Header } from '@/components/Header';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Mail, MapPin, Phone, Send, Loader2 } from 'lucide-react';
import { useState, FormEvent } from 'react';

const contactInfo = [
  { icon: Mail, title: 'Email', value: 'hola@ruta2027.dev', href: 'mailto:hola@ruta2027.dev' },
  { icon: MapPin, title: 'Ubicación', value: 'Madrid, España', href: '#' },
  { icon: Phone, title: 'Teléfono', value: '+34 900 000 000', href: 'tel:+34900000000' },
];

export function Contact() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('loading');
    await new Promise(r => setTimeout(r, 1500)); // Simular API
    setStatus('success');
    setFormData({ name: '', email: '', message: '' });
    setTimeout(() => setStatus('idle'), 3000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div>
      <Header
        title="Contacto"
        subtitle="¿Tienes un proyecto en mente? Escríbenos y te responderemos en menos de 24h."
      />

      <section
        className="bg-white py-16 md:py-24 dark:bg-dark-900"
        aria-labelledby="contact-heading"
      >
        <div className="container-main">
          <div className="grid gap-12 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-1">
              <h2
                id="contact-heading"
                className="text-2xl font-bold text-gray-900 md:text-3xl dark:text-white"
              >
                Información de Contacto
              </h2>
              <div className="space-y-6">
                {contactInfo.map((item, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="bg-primary-100 dark:bg-primary-900/30 dark:text-primary-400 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-primary-600">
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{item.title}</h3>
                      <a
                        href={item.href}
                        className="dark:hover:text-primary-400 text-gray-600 transition-colors hover:text-primary-600 dark:text-gray-400"
                      >
                        {item.value}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
              <Card className="mt-8" padding="lg">
                <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">
                  Horario de Atención
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Lunes a Viernes: 9:00 - 18:00 (CET)
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Sábados y Domingos: Cerrado
                </p>
              </Card>
            </div>

            <div className="lg:col-span-2">
              <Card padding="lg">
                <h2 className="mb-6 text-2xl font-bold text-gray-900 dark:text-white">
                  Envíanos un Mensaje
                </h2>
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="name"
                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        Nombre *
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        className="input"
                        placeholder="Tu nombre"
                        disabled={status === 'loading'}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        Email *
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        className="input"
                        placeholder="tu@email.com"
                        disabled={status === 'loading'}
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="message"
                      className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                    >
                      Mensaje *
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={5}
                      required
                      value={formData.message}
                      onChange={handleChange}
                      className="input resize-y"
                      placeholder="Cuéntanos en qué podemos ayudarte..."
                      disabled={status === 'loading'}
                    ></textarea>
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full sm:w-auto"
                    loading={status === 'loading'}
                  >
                    {status === 'success' ? (
                      <>
                        {' '}
                        Enviado <Send className="h-4 w-4" aria-hidden="true" />
                      </>
                    ) : status === 'loading' ? (
                      <>
                        {' '}
                        Enviando... <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        {' '}
                        Enviar Mensaje <Send className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>
                  {status === 'success' && (
                    <p
                      className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400"
                      role="status"
                    >
                      <span className="relative top-0.5">✓</span> ¡Mensaje enviado correctamente! Te
                      responderemos pronto.
                    </p>
                  )}
                  {status === 'error' && (
                    <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                      Error al enviar. Inténtalo de nuevo más tarde.
                    </p>
                  )}
                </form>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
