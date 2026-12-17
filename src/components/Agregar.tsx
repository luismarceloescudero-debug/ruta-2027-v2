import { useEffect, useRef, useState } from 'react';
import { topeDiario, type ErrorApi } from '@/lib/api';
import { useDatos } from '@/lib/DatosContext';
import { iaJson, MAX_CAPTURAS } from '@/lib/ia';
import {
  camposDe,
  candidatoALugar,
  msgIA,
  newId,
  PROMPT_CAPTURAS,
  promptTexto,
  de,
  TIPOS,
} from '@/lib/lugares';
import { CamposForm, guardarLugar } from './FormLugar';

type Modo = 'captura' | 'texto' | 'mano';
let ultimoModo: Modo = 'captura'; // como `addMode` de la v1: recuerda la última forma elegida
type Cand = Record<string, unknown>;

// openAdd + extract + showCands de la v1.
export function Agregar({ ia, onCerrar }: { ia: boolean; onCerrar: () => void }) {
  const { guardar, avisoDeError } = useDatos();
  const [modo, setModo0] = useState<Modo>(ia ? ultimoModo : 'mano');
  const setModo = (m: Modo) => {
    ultimoModo = m;
    setTocado(true);
    setModo0(m);
    setSt('');
    setCands([]);
  };
  const [st, setSt] = useState('');
  // si la hoja se abrió antes de saber si hay IA, al enterarse se ofrece la última forma elegida
  const [tocado, setTocado] = useState(false);
  useEffect(() => {
    if (ia && !tocado) setModo0(ultimoModo);
  }, [ia, tocado]);
  const [txt, setTxt] = useState('');
  const [c, setC] = useState(() => camposDe({}));
  const [ocupado, setOcupado] = useState(false);
  const [cands, setCands] = useState<Cand[]>([]);
  const [marcados, setMarcados] = useState<boolean[]>([]);
  const imgs = useRef<HTMLInputElement>(null);

  async function extraer() {
    let prompt: string;
    let images: File[] | undefined;
    if (modo === 'captura') {
      const files = imgs.current?.files;
      if (!files || !files.length) return setSt('Elegí al menos una captura.');
      if (files.length > MAX_CAPTURAS) return setSt(`Podés mandar hasta ${MAX_CAPTURAS} capturas por vez.`);
      images = [...files];
      prompt = PROMPT_CAPTURAS;
    } else {
      const t = txt.trim();
      if (!t) return setSt('Pegá un texto o link para buscar lugares.');
      prompt = promptTexto(t);
    }
    setOcupado(true);
    setSt('Claude está leyendo…');
    try {
      const out = await iaJson(prompt, { images });
      const arr = (Array.isArray(out) ? out : []).filter((x: Cand) => x && x.nombre) as Cand[];
      setOcupado(false);
      if (!arr.length) return setSt('No encontré lugares claros. Probá con otra captura o cargalo a mano.');
      setSt(`Encontré ${arr.length}. Destildá los que no quieras y guardá.`);
      setCands(arr);
      setMarcados(arr.map(() => true));
    } catch (e) {
      setOcupado(false);
      const code = (e as ErrorApi)?.code;
      setSt(
        ['not_granted', 'rate_limited', 'tope_diario', 'ia_no_autorizada', 'ia_sin_saldo', 'sin_imagenes'].includes(code)
          ? msgIA(code, 'leer capturas', '', topeDiario())
          : code === 'image_rejected'
            ? 'Alguna imagen no se pudo leer. Probá con capturas PNG o JPG.'
            : 'No se pudo leer. Probá de nuevo o cargalo a mano.'
      );
    }
  }

  async function guardarCands() {
    setOcupado(true);
    try {
      for (const [i, x] of cands.entries()) if (marcados[i]) await guardar(candidatoALugar(x, newId('p'), Date.now()));
      onCerrar();
    } catch {
      setOcupado(false);
      setSt('Se guardaron algunos pero no todos. Revisá la lista y probá de nuevo.');
    }
  }

  async function guardarMano() {
    setOcupado(true);
    const av = await guardarLugar({ id: newId('p'), createdAt: Date.now(), fuente: 'Manual' }, c, guardar, avisoDeError);
    if (!av) return onCerrar();
    setOcupado(false);
    setSt(av);
  }

  const boton = (m: Modo, t: string) => (
    <button data-m={m} aria-pressed={modo === m} onClick={() => setModo(m)}>
      {t}
    </button>
  );
  const acciones = (principal: React.ReactNode) => (
    <div className="actions">
      <button className="btn" id="cancel" onClick={onCerrar}>
        Cancelar
      </button>
      {principal}
    </div>
  );
  const buscar = (
    <button className="btn primary" id="go" disabled={ocupado} onClick={extraer}>
      Buscar lugares
    </button>
  );

  return (
    <>
      <h2>Agregar a tu ruta</h2>
      <div className="seg" role="group" aria-label="Forma de agregar">
        {ia ? (
          <>
            {boton('captura', 'Desde captura')}
            {boton('texto', 'Desde texto')}
          </>
        ) : null}
        {boton('mano', 'A mano')}
      </div>
      {modo === 'captura' ? (
        <>
          <label htmlFor="imgs">Capturas de Instagram</label>
          <input className="field" id="imgs" ref={imgs} type="file" accept="image/*" multiple />
          <p className="hint">
            Sirve una grilla de guardados o la captura de un reel. Claude lee los textos y te muestra lo que encontró antes de guardar.
          </p>
          {acciones(buscar)}
        </>
      ) : modo === 'texto' ? (
        <>
          <label htmlFor="txt">Texto o link del reel</label>
          <textarea
            className="field"
            id="txt"
            value={txt}
            onChange={e => setTxt(e.target.value)}
            placeholder="Pegá la descripción del reel, el link o lo que dice el video"
          />
          {acciones(buscar)}
        </>
      ) : (
        <>
          <CamposForm c={c} set={setC} />
          {acciones(
            <button className="btn primary" id="save" disabled={ocupado} onClick={guardarMano}>
              Agregar lugar
            </button>
          )}
        </>
      )}
      <div className="status" id="st" aria-live="polite">
        {st}
      </div>
      <div id="cands">
        {cands.length ? (
          <>
            {cands.map((x, i) => {
              const donde = [x.localidad, x.provincia].filter(Boolean).join(', ');
              return (
                <label key={i} className="cand" style={{ color: 'var(--ink)', margin: 0 }}>
                  <input
                    type="checkbox"
                    checked={marcados[i]}
                    onChange={e => setMarcados(m => m.map((v, j) => (j === i ? e.target.checked : v)))}
                  />
                  <span>
                    <b>{String(x.nombre)}</b>
                    <span className="meta" style={{ display: 'block' }}>
                      {de(TIPOS, x.tipo) || 'Otro'}
                      {donde ? ', ' + donde : ''}
                      {x.region ? ', ' + String(x.region) : ''}
                    </span>
                    {x.confirmar ? (
                      <span className="check" style={{ display: 'block' }}>
                        Ubicación a confirmar
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })}
            <div className="actions">
              <button className="btn primary" id="saveC" disabled={ocupado} onClick={guardarCands}>
                Guardar seleccionados
              </button>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
