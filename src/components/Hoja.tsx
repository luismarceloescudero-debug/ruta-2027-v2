import { useLayoutEffect, useRef, type ReactNode } from 'react';

// La hoja de la v1 (<dialog id="dlg"><div class="sheet">): modal, se cierra con Esc o tocando afuera.
export function Hoja({ onCerrar, children }: { onCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  // El nombre del diálogo es su título; se recalcula en cada render (la misma hoja pasa de Ficha a Editar).
  useLayoutEffect(() => {
    ref.current?.setAttribute(
      'aria-label',
      ref.current.querySelector('h2, h3')?.textContent?.trim() || 'Detalle'
    );
  });
  // useLayoutEffect: close() corre antes de sacar el <dialog> del DOM, así el foco vuelve a donde estaba.
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) {
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', ''); // navegadores sin <dialog> modal (y jsdom)
    }
    return () => {
      if (d.open && typeof d.close === 'function') d.close();
    };
  }, []);
  return (
    <dialog
      id="dlg"
      ref={ref}
      onCancel={e => {
        e.preventDefault();
        onCerrar();
      }}
      onClick={e => {
        if (e.target === ref.current) onCerrar();
      }}
    >
      <div className="sheet" id="sheet">
        {children}
      </div>
    </dialog>
  );
}
