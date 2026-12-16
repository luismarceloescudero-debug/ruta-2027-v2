// Pantalla Cuentas: misma conducta y textos que viewCuentas/respaldoHTML/syncHTML de ruta-2027/index.html (c960582).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  apiFetch,
  CLAVE_K,
  claveGuardada,
  claveValida,
  normalizarClave,
  nuevaClave,
  type ErrorApi,
} from '@/lib/api';
import { useDatos } from '@/lib/DatosContext';
import { descargar, recargar } from '@/lib/navegador';
import { armarRespaldo, respaldoIgnorados, respaldoValidar, type Doc } from '@/lib/respaldo';
import { safeUrl } from '@/lib/seguridad';

// File.text() falta en navegadores viejos (y en jsdom): FileReader anda en todos.
const leerTexto = (f: File) =>
  new Promise<string>((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => mal(r.error);
    r.readAsText(f);
  });

const INVALIDO = 'Ese código no es válido: son 26 letras y números.';

function cuentasDe(places: Doc[]) {
  const m: Record<string, { n: number; reg: Record<string, number>; tips: number }> = {};
  for (const p of places) {
    const cuenta = p.cuenta as string | undefined;
    if (!cuenta) continue;
    const c = (m[cuenta] = m[cuenta] || { n: 0, reg: {}, tips: 0 });
    c.n++;
    if (p.tipo === 'tip') c.tips++;
    else {
      const r = (p.region as string) || 'A confirmar';
      c.reg[r] = (c.reg[r] || 0) + 1;
    }
  }
  return Object.entries(m).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
}

function Dispositivos({ estado }: { estado: (t: string) => void }) {
  const { places, trips } = useDatos();
  const [entrada, setEntrada] = useState('');
  const [ia, setIa] = useState<{ ia?: boolean; id?: string } | null>(null);
  const [c] = useState(claveGuardada); // después de activar o dejar el código siempre se recarga

  useEffect(() => {
    if (c)
      apiFetch<{ ia?: boolean; id?: string }>('GET', '/api/estado').then(setIa, () => setIa(null));
  }, [c]);

  async function activar(valor: string) {
    const k = normalizarClave(valor);
    if (!claveValida(k)) return estado(INVALIDO);
    try {
      localStorage.setItem(CLAVE_K, k);
    } catch {
      return estado('Este navegador no deja guardar el código.');
    }
    estado('Conectando…');
    try {
      for (const d of [...places, ...trips])
        await apiFetch('PUT', '/api/datos/' + encodeURIComponent(d.id), d, k);
    } catch (e) {
      try {
        localStorage.removeItem(CLAVE_K);
      } catch {
        /* nada que deshacer */
      }
      return estado(
        (e as ErrorApi).code === 'tope_escrituras'
          ? 'Llegaste al tope de guardados de hoy. Probá mañana.'
          : 'No pude conectar. Revisá la conexión y probá de nuevo.'
      );
    }
    recargar();
  }

  if (c)
    return (
      <>
        <p className="sub">
          Sincronizado con el código <b>{c.replace(/(.{4})/g, '$1 ').trim()}</b>. Usalo en otro
          celular o compu para ver lo mismo. Guardalo como una contraseña: es la única llave de tus
          datos.
        </p>
        {ia && (
          <p className="sub" aria-live="polite">
            {ia.ia ? (
              'La IA está activa para tu código.'
            ) : ia.id ? (
              <>
                La IA está apagada para tu código. Para activarla, pasale este ID al dueño de la
                app: <code className="idlargo">{ia.id}</code>{' '}
                <button
                  type="button"
                  className="clearf"
                  onClick={() => navigator.clipboard?.writeText(ia.id!).catch(() => {})}
                >
                  Copiar ID
                </button>
              </>
            ) : null}
          </p>
        )}
        <div className="actions">
          <button
            className="btn"
            onClick={() => {
              try {
                localStorage.removeItem(CLAVE_K);
              } catch {
                /* igual recarga */
              }
              recargar();
            }}
          >
            Dejar de sincronizar acá
          </button>
        </div>
      </>
    );

  return (
    <>
      <p className="sub">
        Creá un código para tener tus lugares en el celular y en la compu: quien lo tenga ve tus
        datos, guardalo como una contraseña.
      </p>
      <div className="actions">
        <button className="btn" onClick={() => activar(nuevaClave())}>
          Crear código
        </button>
      </div>
      <label htmlFor="syIn">¿Ya tenés uno?</label>
      <input
        className="field"
        id="syIn"
        autoComplete="off"
        autoCapitalize="characters"
        placeholder="ABCD EFGH IJKL …"
        value={entrada}
        onChange={e => setEntrada(e.target.value)}
      />
      <div className="actions">
        <button className="btn" onClick={() => activar(entrada)}>
          Usar código
        </button>
      </div>
    </>
  );
}

function Respaldo() {
  const { places, trips, guardar, avisoDeError } = useDatos();
  const [st, setSt] = useState('');
  const archivo = useRef<HTMLInputElement>(null);

  function exportar() {
    const docs = [...places, ...trips];
    const { nombre, texto } = armarRespaldo(docs);
    descargar(nombre, texto);
    setSt(`Exportado${docs.length === 1 ? '' : 's'}: ${docs.length}.`);
  }

  async function importar(f: File | undefined) {
    if (!f) return;
    let o: unknown, docs: Doc[];
    try {
      o = JSON.parse(await leerTexto(f));
      docs = respaldoValidar(o);
    } catch {
      return setSt('Ese archivo no es una copia de Ruta 2027.');
    }
    let ok = 0,
      fallo: unknown = null;
    for (const d of docs) {
      try {
        await guardar(d);
        ok++;
      } catch (e) {
        fallo = e;
        break;
      }
    }
    const ign = respaldoIgnorados(o, docs);
    setSt(
      (fallo
        ? `Se importaron ${ok} de ${docs.length}. ${avisoDeError(fallo)}`
        : `Importado${ok === 1 ? '' : 's'}: ${ok}.`) +
        (ign ? ` ${ign} ignorado${ign === 1 ? '' : 's'} (formato inválido).` : '')
    );
  }

  return (
    <section className="card">
      <h2>Copia de seguridad</h2>
      <p className="sub">
        Bajá tus lugares y viajes en un archivo, o recuperalos desde uno. Importar suma y actualiza;
        no borra nada.
      </p>
      <div className="actions">
        <button className="btn" onClick={exportar}>
          Exportar
        </button>
        <button className="btn" onClick={() => archivo.current?.click()}>
          Importar
        </button>
        <input
          type="file"
          ref={archivo}
          aria-label="Archivo de copia"
          accept="application/json,.json"
          hidden
          onChange={e => {
            importar(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      <h2 style={{ marginTop: 18 }}>Tus dispositivos</h2>
      <Dispositivos estado={setSt} />
      <div className="status" aria-live="polite">
        {st}
      </div>
    </section>
  );
}

export function Cuentas() {
  const { places, aviso } = useDatos();
  const lista = cuentasDe(places);
  return (
    <section>
      <h1>Cuentas</h1>
      {aviso && <div className="notice">{aviso}</div>}
      {!lista.length && (
        <div className="empty">
          <strong>Sin cuentas todavía</strong>
          Cuando importes tus guardados de Instagram, acá vas a ver qué perfiles de viajes guardás
          más.
        </div>
      )}
      <Respaldo />
      {!!lista.length && (
        <>
          <div className="region">
            <h2>Cuentas que más guardás</h2>
            <span>{lista.length}</span>
          </div>
          {lista.map(([c, v]) => {
            const regs = Object.entries(v.reg)
              .sort((a, b) => b[1] - a[1])
              .map(([r]) => r)
              .slice(0, 3)
              .join(', ');
            return (
              <div
                key={c}
                className="row"
                style={{ ['--c' as string]: 'var(--lake)', cursor: 'default' }}
              >
                <span className="bar" aria-hidden="true" />
                <span>
                  <a
                    className="name"
                    href={safeUrl(`https://www.instagram.com/${encodeURIComponent(c)}/`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'inherit', display: 'inline-block', padding: '4px 0' }}
                  >
                    @{c}
                  </a>
                  <span className="meta" style={{ display: 'block' }}>
                    {regs || 'Tips de viaje'}
                    {v.tips && regs ? `, ${v.tips} ${v.tips === 1 ? 'tip' : 'tips'}` : ''}
                  </span>
                </span>
                <span className="right">
                  <span className="pill">
                    {v.n} {v.n === 1 ? 'guardado' : 'guardados'}
                  </span>
                  <br />
                  <Link
                    className="btn"
                    to={`/lugares?cuenta=${encodeURIComponent(c)}`}
                    style={{
                      padding: '8px 12px',
                      fontSize: '0.8438rem',
                      marginTop: 4,
                      display: 'inline-block',
                    }}
                  >
                    Ver lugares
                  </Link>
                </span>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
