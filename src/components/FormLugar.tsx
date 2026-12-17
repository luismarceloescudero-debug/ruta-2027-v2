import { useState } from 'react';
import { useDatos } from '@/lib/DatosContext';
import {
  camposDe,
  contactoAviso,
  ESTADOS,
  hoyISO,
  leerLugar,
  REGIONES,
  TIPOS,
  type CamposLugar,
} from '@/lib/lugares';
import type { Doc } from '@/lib/respaldo';
import { safeUrl } from '@/lib/seguridad';

// placeFields de la v1, controlado.
export function CamposForm({ c, set }: { c: CamposLugar; set: (c: CamposLugar) => void }) {
  const campo = (k: keyof CamposLugar) => ({
    value: c[k] as string,
    onChange: (e: { target: { value: string } }) => set({ ...c, [k]: e.target.value }),
  });
  const sel = (id: string, k: keyof CamposLugar, obj: Record<string, string>) => (
    <select className="field" id={id} {...campo(k)}>
      {Object.entries(obj).map(([v, t]) => (
        <option key={v} value={v}>
          {t}
        </option>
      ))}
    </select>
  );
  return (
    <>
      <label htmlFor="pNombre">Nombre</label>
      <input className="field" id="pNombre" required {...campo('nombre')} />
      <div className="two">
        <div>
          <label htmlFor="pLoc">Localidad</label>
          <input className="field" id="pLoc" {...campo('localidad')} />
        </div>
        <div>
          <label htmlFor="pProv">Provincia</label>
          <input className="field" id="pProv" {...campo('provincia')} />
        </div>
      </div>
      <div className="two">
        <div>
          <label htmlFor="pReg">Región</label>
          {sel('pReg', 'region', Object.fromEntries(REGIONES.map(r => [r, r])))}
        </div>
        <div>
          <label htmlFor="pTipo">Tipo</label>
          {sel('pTipo', 'tipo', TIPOS)}
        </div>
      </div>
      <div className="two">
        <div>
          <label htmlFor="pEst">Estado</label>
          {sel('pEst', 'estado', ESTADOS)}
        </div>
        <div>
          <label htmlFor="pPrecio">Precio</label>
          <input className="field" id="pPrecio" placeholder="Ej: $40.000 la noche" {...campo('precio')} />
        </div>
      </div>
      <label htmlFor="pLink">Link del reel</label>
      <input className="field" id="pLink" type="url" placeholder="https://www.instagram.com/reel/…" {...campo('link')} />
      <div className="two">
        <div>
          <label htmlFor="pMail">Mail del lugar</label>
          <input className="field" id="pMail" type="email" autoComplete="off" placeholder="reservas@..." {...campo('mail')} />
        </div>
        <div>
          <label htmlFor="pWa">WhatsApp del lugar</label>
          <input className="field" id="pWa" type="tel" autoComplete="off" placeholder="+54 9 11 2345 6789" {...campo('wa')} />
        </div>
      </div>
      <p className="hint">Solo sirve para consultar disponibilidad. Lo cargás vos: nunca se deduce.</p>
      <label htmlFor="pNota">Notas</label>
      <textarea className="field" id="pNota" {...campo('nota')} />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--ink)' }}>
        <input type="checkbox" id="pConf" checked={c.confirmar} onChange={e => set({ ...c, confirmar: e.target.checked })} />{' '}
        Ubicación a confirmar
      </label>
    </>
  );
}

// Guardar con los mismos chequeos que la v1 (contacto válido y nombre). Devuelve el aviso o "" si guardó.
export async function guardarLugar(
  base: Record<string, unknown>,
  c: CamposLugar,
  guardar: (d: Doc) => Promise<void>,
  avisoDeError: (e: unknown) => string
): Promise<string> {
  const ca = contactoAviso(c.mail, c.wa);
  if (ca) return ca;
  const p = leerLugar(base, c, hoyISO());
  if (!p.nombre) return 'Poné un nombre para guardar el lugar.';
  try {
    await guardar(p);
    return '';
  } catch (e) {
    return avisoDeError(e);
  }
}

// openPlace de la v1.
export function EditarLugar({ p, onCerrar }: { p: Doc; onCerrar: () => void }) {
  const { guardar, borrar, avisoDeError } = useDatos();
  const [c, setC] = useState(() => camposDe(p));
  const [st, setSt] = useState('');
  const [armado, setArmado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const link = safeUrl(p.link);
  const cuenta = p.cuenta ? String(p.cuenta) : '';

  async function eliminar() {
    if (!armado) return setArmado(true);
    try {
      await borrar(p);
      onCerrar();
    } catch (e) {
      setSt(avisoDeError(e));
    }
  }
  async function guardarCambios() {
    setOcupado(true);
    const av = await guardarLugar(p, c, guardar, avisoDeError);
    if (!av) return onCerrar();
    setOcupado(false);
    setSt(av);
  }

  return (
    <>
      <h2>Editar lugar</h2>
      <CamposForm c={c} set={setC} />
      {link ? (
        <p className="hint">
          <a href={link} target="_blank" rel="noopener noreferrer">
            Abrir el reel en Instagram
          </a>
          {cuenta ? (
            <>
              , publicado por{' '}
              <a href={safeUrl(`https://www.instagram.com/${encodeURIComponent(cuenta)}/`)} target="_blank" rel="noopener noreferrer">
                @{cuenta}
              </a>
            </>
          ) : null}
        </p>
      ) : null}
      <label>Fotos y fotogramas</label>
      <p className="hint">Las fotos todavía no están disponibles en la web.</p>
      <div className="status" id="st">
        {st}
      </div>
      <div className="actions">
        <button className="btn danger" id="del" onClick={eliminar}>
          {armado ? 'Tocá de nuevo para eliminar' : 'Eliminar'}
        </button>
        <button className="btn" id="cancel" onClick={onCerrar}>
          Cancelar
        </button>
        <button className="btn primary" id="save" disabled={ocupado} onClick={guardarCambios}>
          Guardar cambios
        </button>
      </div>
    </>
  );
}
