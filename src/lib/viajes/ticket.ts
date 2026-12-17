// leerTicket de ruta-2027/index.html (c960582): primero el OCR en el celular (Tesseract, archivos en /ocr/ del propio
// sitio, se bajan solo al tocar «Leer un ticket»); la IA solo si el OCR no encuentra ningún importe. La foto no se guarda.
import { topeDiario, type ErrorApi } from '../api';
import { msgIA } from '../lugares';
import { ticketDeIA, ticketDeTexto, ticketPrompt, type Gasto } from './gastos';

type Tess = {
  createWorker: (
    lang: string,
    oem: number,
    o: Record<string, unknown>
  ) => Promise<{
    setParameters: (p: Record<string, string>) => Promise<unknown>;
    recognize: (img: Blob) => Promise<{ data?: { text?: string } }>;
    terminate: () => Promise<unknown>;
  }>;
};
declare global {
  interface Window {
    Tesseract?: Tess;
  }
}

export const OCR_ESPERA_MS = 90000;
const conTope = <T>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, mal) => setTimeout(() => mal(new Error('tiempo')), ms))]);

// La foto se achica antes de leerla (lado largo 1000 px) y después se descarta.
export async function reducirImagen(f: Blob, lado = 1000): Promise<Blob> {
  try {
    if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return f;
    const bm = await createImageBitmap(f),
      k = Math.min(1, lado / Math.max(bm.width, bm.height)),
      c = document.createElement('canvas');
    c.width = Math.round(bm.width * k);
    c.height = Math.round(bm.height * k);
    c.getContext('2d')?.drawImage(bm, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/jpeg', 0.7));
    return b && b.size < f.size ? b : f;
  } catch {
    return f;
  }
}

async function ocrCargarLib() {
  if (window.Tesseract) return;
  await new Promise<void>((ok, mal) => {
    const s = document.createElement('script');
    s.src = '/ocr/tesseract.min.js';
    s.onload = () => ok();
    s.onerror = () => mal(new Error('sin_ocr'));
    document.head.appendChild(s);
  });
}
// Una sola columna (modo 4) lee bien comprobantes; si no aparece ningún importe, segunda pasada en «texto disperso» (11).
// El worker en uso: si vence el tope de espera se corta (no sigue gastando batería en el celular)
let ocrW: { terminate: () => Promise<unknown> } | null = null;
export async function ocrCortar() {
  const w = ocrW;
  ocrW = null;
  try {
    await w?.terminate();
  } catch {
    /* ya terminado */
  }
}
export async function ocrLeer(f: Blob) {
  if (!/^https?:$/.test(location.protocol)) throw new Error('sin_ocr');
  await ocrCargarLib();
  const T = window.Tesseract;
  if (!T) throw new Error('sin_ocr');
  const img = await reducirImagen(f, 1600);
  const w = await T.createWorker('spa', 1, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr/',
    langPath: '/ocr/lang',
    workerBlobURL: false,
    gzip: true,
  });
  ocrW = w;
  const pasada = async (m: string) => {
    await w.setParameters({ tessedit_pageseg_mode: m });
    const r = await w.recognize(img);
    return String(r?.data?.text || '');
  };
  try {
    let t = await pasada('4');
    if (!ticketDeTexto(t, Date.now())) t += '\n' + (await pasada('11'));
    return t;
  } finally {
    if (ocrW === w) ocrW = null;
    try {
      await w.terminate();
    } catch {
      /* ya terminado */
    }
  }
}

export type Lectura = { ticket: Gasto; via: 'ocr' | 'ia' } | { error: string };
export type DepsTicket = {
  ocr: (f: File) => Promise<string>;
  cortar?: () => Promise<void>;
  ia: ((prompt: string, img: Blob) => Promise<unknown>) | null;
  ahora?: () => number;
};

export async function leerTicket(f: File | null | undefined, d: DepsTicket): Promise<Lectura> {
  const ahora = d.ahora || Date.now;
  if (!f || !/^image\//.test(f.type || ''))
    return { error: 'Eso no es una imagen: sacale una foto al ticket o hacé una captura.' };
  if (!(f.size <= 15 * 1024 * 1024))
    return { error: 'La imagen pesa demasiado (más de 15 MB). Probá con una captura.' };
  try {
    const t = ticketDeTexto(await conTope(d.ocr(f), OCR_ESPERA_MS), ahora());
    if (t) return { ticket: t, via: 'ocr' };
  } catch {
    await d.cortar?.(); // sin OCR o tope vencido: se corta el worker y se prueba con la IA
  }
  if (!d.ia) return { error: 'No pude leer un importe en la imagen. Cargá el gasto a mano.' };
  try {
    const t = ticketDeIA(await d.ia(ticketPrompt(), await reducirImagen(f)), ahora());
    return t
      ? { ticket: t, via: 'ia' }
      : { error: 'No pude leer un monto en esa imagen. Probá con otra foto o cargalo a mano.' };
  } catch (e) {
    const c = (e as ErrorApi)?.code;
    return {
      error:
        c === 'sin_imagenes' || c === 'not_granted'
          ? 'La lectura con IA todavía no está activa: cargá el gasto a mano.'
          : msgIA(c, 'leer el ticket', 'No pude leer el ticket. Cargalo a mano.', topeDiario()),
    };
  }
}
