'use client';

import { useState, useEffect } from 'react';
import {
  Plus,
  Download,
  Upload,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  XCircle,
  Key,
  Github,
  Database,
  Brain,
  Shield,
  Trash2,
  Copy,
} from 'lucide-react';
import { usePlaces } from '@/lib/store/usePlaces';
import { useTrips } from '@/lib/store/useTrips';
import { usePlan } from '@/lib/store/usePlan';

const CLAVE_KEY = 'ruta2027_clave';
const SYNC_KEY = 'ruta2027_sync';

function nuevaClave() {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  return [...crypto.getRandomValues(new Uint8Array(26))].map(x => A[x & 31]).join('');
}
function formatoClave(c: string) {
  return c.replace(/(.{4})/g, '$1 ').trim();
}

export default function CuentasClient() {
  const { places } = usePlaces();
  const { trips } = useTrips();
  const { setPlan } = usePlan();

  const [clave, setClave] = useState(() => localStorage.getItem(CLAVE_KEY) || '');
  const [syncStatus, setSyncStatus] = useState<'local' | 'synced' | 'error'>('local');
  const [auditoria, setAuditoria] = useState<any>(null);
  const [iaStatus, setIaStatus] = useState<{ active: boolean; id?: string } | null>(null);
  const [msg, setMsg] = useState('');
  const [backupFile, setBackupFile] = useState<File | null>(null);

  // Cargar estado
  useEffect(() => {
    const k = localStorage.getItem(CLAVE_KEY);
    if (k) {
      setClave(k);
      setSyncStatus('synced');
    } else {
      setSyncStatus('local');
    }
    // IA status mock
    setIaStatus({ active: false, id: 'tu-id-aquí' });
  }, []);

  // Cuentas guardadas
  const cuentas = new Map<string, { n: number; tips: number; regiones: Set<string> }>();
  places.forEach(p => {
    if (!p.cuenta) return;
    const c = cuentas.get(p.cuenta) || { n: 0, tips: 0, regiones: new Set() };
    c.n++;
    if (p.tipo === 'tip') c.tips++;
    else c.regiones.add(p.region || 'A confirmar');
    cuentas.set(p.cuenta, c);
  });

  // Backup / Restore
  const exportar = () => {
    const data = {
      app: 'ruta2027',
      v: 1,
      fecha: new Date().toISOString(),
      docs: [...places, ...trips],
    };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ruta2027-${data.fecha.slice(0, 10)}.json`;
    a.click();
    a.remove();
    setMsg(`Exportados ${data.docs.length} items.`);
  };
  const importar = async (file: File) => {
    try {
      const txt = await file.text();
      const o = JSON.parse(txt);
      const docs = (Array.isArray(o) ? o : o.docs || []).filter(
        (d: any) => d && (d.kind === 'place' || d.kind === 'trip')
      );
      let ok = 0;
      const { upsert: upP } = usePlaces.getState();
      const { upsert: upT } = useTrips.getState();
      for (const d of docs) {
        if (d.kind === 'place') upP(d);
        else upT(d);
        ok++;
      }
      setMsg(`Importados ${ok} de ${docs.length}.`);
    } catch {
      setMsg('Archivo inválido.');
    }
  };

  // Generar / Usar clave
  const generarClave = () => {
    const c = nuevaClave();
    localStorage.setItem(CLAVE_KEY, c);
    setClave(c);
    setSyncStatus('synced');
    setMsg('Clave generada. Guardala como contraseña.');
  };
  const usarClave = (c: string) => {
    c = c.toUpperCase().replace(/[^A-Z2-7]/g, '');
    if (!/^[A-Z2-7]{26}$/.test(c)) {
      setMsg('Clave inválida (26 chars A-Z 2-7).');
      return;
    }
    localStorage.setItem(CLAVE_KEY, c);
    setClave(c);
    setSyncStatus('synced');
    setMsg('Clave guardada. Recargá para sincronizar.');
  };
  const borrarClave = () => {
    localStorage.removeItem(CLAVE_KEY);
    setClave('');
    setSyncStatus('local');
    setMsg('Sincronización desactivada.');
  };

  // Auditoría mock
  const cargarAuditoria = async () => {
    setMsg('Cargando auditoría…');
    await new Promise(r => setTimeout(r, 800));
    setAuditoria({
      total: 12,
      ok: 9,
      vacias: 2,
      errores: 1,
      msMedio: 420,
      dominios: [
        { dominio: 'booking.com', n: 5 },
        { dominio: 'airbnb.com', n: 3 },
      ],
      alertas: ['Pocas búsquedas en Chile'],
      filas: Array.from({ length: 5 }, (_, i) => ({
        ts: Date.now() - i * 864e5,
        q: 'cabaña bariloche',
        tipo: 'web',
        estado: 'ok',
        n: 12,
        ms: 310,
        urls: [{ u: 'https://booking.com/...' }],
      })),
    });
    setMsg('Auditoría cargada.');
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl">Cuentas y sincronización</h2>

      {/* Backup */}
      <section className="card space-y-3">
        <h3 className="font-medium">Copia de seguridad</h3>
        <p className="text-muted text-sm">
          Bajá tus lugares y viajes en un archivo, o recuperalos. Importar suma y actualiza; no
          borra.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={exportar}>
            <Download className="mr-1 h-4 w-4" /> Exportar JSON
          </button>
          <input
            type="file"
            accept=".json"
            onChange={e => e.target.files?.[0] && importar(e.target.files[0])}
            className="input w-auto"
            style={{ display: 'none' }}
            id="imp"
            ref={el => el?.click()}
          />
          <button className="btn" onClick={() => document.getElementById('imp')?.click()}>
            <Upload className="mr-1 h-4 w-4" /> Importar
          </button>
        </div>
      </section>

      {/* Sincronización */}
      <section className="card space-y-3">
        <h3 className="font-medium">Tus dispositivos</h3>
        {syncStatus === 'local' && (
          <>
            <p className="text-muted text-sm">
              Modo local: tus datos quedan solo en este navegador.
            </p>
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" onClick={generarClave}>
                <Key className="mr-1 h-4 w-4" /> Crear código de sincronización
              </button>
              <button
                className="btn"
                onClick={() => {
                  const c = prompt('Pegá tu código de 26 chars:');
                  if (c) usarClave(c);
                }}
              >
                Usar código existente
              </button>
            </div>
          </>
        )}
        {syncStatus === 'synced' && (
          <>
            <p className="text-sm">
              Sincronizado con código{' '}
              <code className="bg-card2 rounded px-1">{formatoClave(clave)}</code>.
            </p>
            <p className="text-muted text-xs">
              Usá este código en otro celular/PC para ver lo mismo. Guardalo como contraseña.
            </p>
            <button className="btn danger" onClick={borrarClave}>
              <Trash2 className="mr-1 h-4 w-4" /> Dejar de sincronizar acá
            </button>
          </>
        )}
        {msg && <p className={`text-sm ${msg.startsWith('Error') ? 'text-roca' : ''}`}>{msg}</p>}
      </section>

      {/* Cuentas de Instagram */}
      {cuentas.size && (
        <section className="card space-y-3">
          <h3 className="font-medium">Cuentas que más guardás</h3>
          <div className="space-y-2">
            {[...cuentas.entries()]
              .sort((a, b) => b[1].n - a[1].n)
              .map(([cuenta, v]) => (
                <div key={cuenta} className="row">
                  <span className="bar" style={{ '--c': 'var(--lake)' }} />
                  <span>
                    <a
                      className="name"
                      href={`https://instagram.com/${cuenta}`}
                      target="_blank"
                      rel="noopener"
                    >
                      @{cuenta}
                    </a>
                    <span className="meta" style={{ display: 'block' }}>
                      {[...v.regiones].slice(0, 3).join(', ')}
                      {v.tips ? ` · ${v.tips} tips` : ''}
                    </span>
                  </span>
                  <span className="right">
                    <span className="pill">{v.n} guardados</span>
                  </span>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Auditoría */}
      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Auditoría de búsquedas</h3>
          <button className="btn ghost" onClick={cargarAuditoria} disabled={!!auditoria}>
            <RefreshCw className="mr-1 h-4 w-4" /> {auditoria ? 'Actualizar' : 'Cargar'}
          </button>
        </div>
        {auditoria && (
          <>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div className="bg-card2 rounded p-2">
                <b>{auditoria.total}</b> búsquedas
              </div>
              <div className="bg-card2 rounded p-2">
                <b>{Math.round((auditoria.ok / auditoria.total) * 100)}%</b> con resultados
              </div>
              <div className="bg-card2 rounded p-2">
                <b>{auditoria.msMedio} ms</b> tiempo medio
              </div>
            </div>
            <p className="text-muted text-xs">
              Dominios: {auditoria.dominios.map((d: any) => `${d.dominio} (${d.n})`).join(', ')}
            </p>
            {auditoria.alertas.length && (
              <p className="text-roca text-sm">⚠ {auditoria.alertas.join('; ')}</p>
            )}
            <details className="border-line border-t pt-2 text-sm">
              <summary>Ver últimas búsquedas</summary>
              <ul className="mt-1 space-y-1">
                {auditoria.filas.map((f: any) => (
                  <li key={f.ts} className="flex gap-2">
                    <span
                      className={
                        f.estado === 'ok'
                          ? 'text-green'
                          : f.estado === 'vacio'
                            ? 'text-amarillo'
                            : 'text-roca'
                      }
                    >
                      {f.estado.toUpperCase()}
                    </span>
                    <b>{f.q}</b>{' '}
                    <span className="text-muted">
                      {f.tipo} · {f.n} res · {f.ms}ms
                    </span>
                  </li>
                ))}
              </ul>
            </details>
            <button
              className="btn ghost"
              onClick={() => navigator.clipboard.writeText(JSON.stringify(auditoria, null, 1))}
            >
              <Copy className="mr-1 h-4 w-4" /> Copiar JSON para auditar con otra IA
            </button>
          </>
        )}
      </section>

      {/* Estado IA */}
      <section className="card space-y-3">
        <h3 className="flex items-center gap-2 font-medium">
          <Brain className="h-5 w-5" /> IA (DeepSeek / Worker)
        </h3>
        {iaStatus && (
          <>
            <p className="text-sm">
              {iaStatus.active ? (
                <span className="text-green">● Activa</span>
              ) : (
                <span className="text-muted">● Inactiva</span>
              )}{' '}
              para tu código.
            </p>
            {iaStatus.id && (
              <p className="text-muted text-xs">
                ID de tu código: <code className="bg-card2 rounded px-1">{iaStatus.id}</code>{' '}
                (pasale este ID al admin del Worker para activar IA).
              </p>
            )}
            <p className="text-muted text-xs">
              Si la IA no está activa, la app usa solo tus datos locales y búsquedas web básicas.
            </p>
          </>
        )}
      </section>

      {/* Version */}
      <section className="card">
        <h3 className="font-medium">Versión de la app</h3>
        <p className="text-muted text-sm">Versión de desarrollo (Next.js 14 + TS + Tailwind).</p>
      </section>
    </div>
  );
}
