import Shell from '@/components/shell/Shell';
import '@/app/globals.css';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content="#E9F0F5" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#142038" media="(prefers-color-scheme: dark)" />
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem("ruta2027_theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;}catch{}`,
          }}
        />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
