// Pantallas Lugares y Tips (spec docs/specs/fase-5.md, criterio 2). IA y Worker simulados: nunca la base real.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';
import { workerFalso } from '@/test/workerFalso';

const CLAVE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const L = (id: string, nombre: string, extra: Record<string, unknown> = {}) => ({
  id, kind: 'place', nombre, tipo: 'naturaleza', region: 'Cuyo', ...extra,
});
const DOCS = [
  L('a', 'Zeta', { localidad: 'Merlo', provincia: 'San Luis' }),
  L('b', 'Alfa', { tipo: 'alojamiento', estado: 'visitado', cuenta: 'viajera', precio: '$40.000' }),
  L('c', 'Beta', { region: 'Patagonia', tipo: 'gastronomia', link: 'https://www.instagram.com/reel/Xy1/' }),
  L('t', 'Truco de millas', { tipo: 'tip', cuenta: 'millero', nota: 'vuelos baratos' }),
];

function abrir(ruta: string, docs: unknown[] = DOCS) {
  localStorage.setItem('ruta2027', JSON.stringify(docs));
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>
  );
}
const guardados = () => JSON.parse(localStorage.getItem('ruta2027') || '[]') as Record<string, unknown>[];
const regiones = () => screen.queryAllByRole('heading', { level: 2 }).map(h => h.textContent);

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Lugares', () => {
  it('agrupa por región en el orden de la v1, ordena por nombre y deja los tips afuera', () => {
    abrir('/lugares');
    expect(regiones()).toEqual(['Patagonia', 'Cuyo']);
    const filas = screen.getAllByRole('button', { name: /Alfa|Zeta|Beta/ }).map(b => b.dataset.place);
    expect(filas).toEqual(['c', 'b', 'a']);
    expect(screen.queryByText('Truco de millas')).toBeNull();
  });

  it('la fila muestra tipo, lugar, cuenta, estado, precio y el reel fuera del botón', () => {
    abrir('/lugares');
    const alfa = screen.getByRole('button', { name: /Alfa/ });
    expect(alfa.textContent).toContain('Alojamiento');
    expect(alfa.textContent).toContain('@viajera');
    expect(alfa.textContent).toContain('Visitado');
    expect(alfa.textContent).toContain('$40.000');
    const reel = screen.getByRole('link', { name: 'Ver reel' });
    expect(reel.getAttribute('href')).toBe('https://www.instagram.com/reel/Xy1/');
    expect(reel.getAttribute('rel')).toBe('noopener noreferrer');
    expect(reel.closest('button')).toBeNull();
  });

  it('buscar, filtrar, «nada con esos filtros» y limpiar', () => {
    abrir('/lugares');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'merlo' } });
    expect(screen.getAllByRole('button', { name: /Zeta|Alfa|Beta/ })).toHaveLength(1);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'reservado' } });
    expect(screen.getByText('Nada con esos filtros')).toBeTruthy();
    fireEvent.click(screen.getByText('Limpiar búsqueda y filtros'));
    expect(regiones()).toEqual(['Patagonia', 'Cuyo']);
    fireEvent.change(screen.getByLabelText('Tipo'), { target: { value: 'gastronomia' } });
    expect(regiones()).toEqual(['Patagonia']);
  });

  it('sin lugares dice que la ruta está vacía', () => {
    abrir('/lugares', []);
    expect(screen.getByText('Tu ruta está vacía')).toBeTruthy();
    expect(screen.getByText(/^Modo local: tus lugares se guardan solo en este navegador/)).toBeTruthy();
  });

  it('?cuenta= busca esa cuenta; si solo tiene tips va a Tips', async () => {
    abrir('/lugares?cuenta=viajera');
    await waitFor(() => expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('viajera'));
    expect(screen.getAllByRole('button', { name: /Alfa|Zeta|Beta/ })).toHaveLength(1);
    cleanup();
    abrir('/lugares?cuenta=millero');
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Tips' })).toBeTruthy());
    expect(screen.getByText('Truco de millas')).toBeTruthy();
  });

  it('agregar a mano: avisa sin nombre, valida el contacto y guarda como la v1', async () => {
    abrir('/lugares', []);
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByRole('button', { name: 'A mano', pressed: true })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Agregar lugar' }));
    await screen.findByText('Poné un nombre para guardar el lugar.');
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: ' Cabaña Sol ' } });
    fireEvent.change(screen.getByLabelText('WhatsApp del lugar'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar lugar' }));
    await screen.findByText(/entre 8 y 15 dígitos/);
    fireEvent.change(screen.getByLabelText('WhatsApp del lugar'), { target: { value: '+54 9 2611 234567' } });
    fireEvent.change(within(document.getElementById('sheet')!).getByLabelText('Región'), { target: { value: 'Patagonia' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar lugar' }));
    await waitFor(() => expect(guardados()).toHaveLength(1));
    expect(guardados()[0]).toMatchObject({
      kind: 'place', fuente: 'Manual', nombre: 'Cabaña Sol', region: 'Patagonia', tipo: 'alojamiento', estado: 'quiero',
      contacto: { wa: '5492611234567' },
    });
    expect(String(guardados()[0].id)).toMatch(/^p_/);
    expect(await screen.findByRole('button', { name: /Cabaña Sol/ })).toBeTruthy();
  });

  it('ficha: acciones, Editar guarda los cambios y Eliminar pide doble toque', async () => {
    abrir('/lugares');
    fireEvent.click(screen.getByRole('button', { name: /Beta/ }));
    const hoja = within(document.getElementById('sheet')!);
    expect(hoja.getByRole('link', { name: 'Ver reel' }).getAttribute('href')).toBe('https://www.instagram.com/reel/Xy1/');
    expect(hoja.getByRole('link', { name: 'Abrir en Google Maps' })).toBeTruthy();
    expect(hoja.getByText('Para ver cómo llegar, cargá tu salida en Planear.')).toBeTruthy();
    fireEvent.click(hoja.getByRole('button', { name: 'Editar' }));
    const ed = within(document.getElementById('sheet')!);
    fireEvent.change(ed.getByLabelText('Nombre'), { target: { value: 'Beta 2' } });
    fireEvent.click(ed.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(guardados().find(p => p.id === 'c')?.nombre).toBe('Beta 2'));
    fireEvent.click(await screen.findByRole('button', { name: /Beta 2/ }));
    fireEvent.click(within(document.getElementById('sheet')!).getByRole('button', { name: 'Editar' }));
    const del = within(document.getElementById('sheet')!).getByRole('button', { name: 'Eliminar' });
    fireEvent.click(del);
    expect(guardados()).toHaveLength(4);
    fireEvent.click(within(document.getElementById('sheet')!).getByRole('button', { name: 'Tocá de nuevo para eliminar' }));
    await waitFor(() => expect(guardados().map(p => p.id)).toEqual(['a', 'b', 't']));
  });

  it('ficha de alojamiento con plan: Booking directo y la consulta por WhatsApp se anota', async () => {
    localStorage.setItem('ruta2027_plan', JSON.stringify({ salida: 'Mendoza', desde: '2027-03-24', hasta: '2027-03-28', personas: 2 }));
    abrir('/lugares', [L('x', 'Cabaña', { tipo: 'alojamiento', localidad: 'Merlo', contacto: { wa: '5492611234567' } })]);
    fireEvent.click(screen.getByRole('button', { name: /Cabaña/ }));
    const hoja = within(document.getElementById('sheet')!);
    expect(hoja.getByRole('link', { name: 'Reservar en Booking' }).getAttribute('href')).toMatch(/^https:\/\/www\.booking\.com\//);
    const wa = hoja.getByRole('link', { name: 'Consultar por WhatsApp' });
    expect(wa.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/5492611234567\?text=/);
    wa.addEventListener('click', e => e.preventDefault());
    fireEvent.click(wa);
    expect(JSON.parse(localStorage.getItem('ruta2027_consultas') || '[]')).toHaveLength(1);
    expect(hoja.getByText('Falta el mail del lugar: cargalo en Editar.')).toBeTruthy();
  });

  it('un nombre con HTML se muestra como texto', () => {
    abrir('/lugares', [L('x', '<img src=x onerror=alert(1)>')]);
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('Tips', () => {
  it('lista solo tips y busca por nombre, nota o cuenta', () => {
    abrir('/tips');
    expect(screen.getByText('Truco de millas')).toBeTruthy();
    expect(screen.queryByText('Alfa')).toBeNull();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nada que ver' } });
    expect(screen.queryByText('Truco de millas')).toBeNull();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'baratos' } });
    expect(screen.getByText('Truco de millas')).toBeTruthy();
  });
  it('sin tips lo dice', () => {
    abrir('/tips', [DOCS[0]]);
    expect(screen.getByText('Sin tips todavía')).toBeTruthy();
  });
});

describe('IA por /api/ia (simulada)', () => {
  let respuestaIA: () => Response;
  const pedidosIA: unknown[] = [];
  beforeEach(() => {
    const w = workerFalso();
    pedidosIA.length = 0;
    vi.stubGlobal('fetch', async (ruta: RequestInfo | URL, init: RequestInit = {}) => {
      if (String(ruta) === '/api/estado') return new Response(JSON.stringify({ ia: true }), { status: 200 });
      if (String(ruta) === '/api/ia') {
        pedidosIA.push(JSON.parse(String(init.body)));
        return respuestaIA();
      }
      return w.fetch(ruta, init);
    });
    localStorage.setItem('ruta2027_clave', CLAVE);
  });
  const ok = (result: unknown) => () => new Response(JSON.stringify({ result }), { status: 200 });
  const abrirNube = () =>
    render(
      <MemoryRouter initialEntries={['/lugares']}>
        <App />
      </MemoryRouter>
    );

  it('desde texto: muestra candidatos, se destilda uno y guarda el resto normalizado', async () => {
    respuestaIA = ok([
      { nombre: 'Lago Escondido', localidad: 'Ushuaia', provincia: 'Tierra del Fuego', region: 'Patagonia', tipo: 'naturaleza' },
      { nombre: 'Hotel raro', region: 'Marte', tipo: 'hotel', confirmar: true },
      { sin: 'nombre' },
    ]);
    abrirNube();
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Desde texto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Buscar lugares' }));
    expect(screen.getByText('Pegá un texto o link para buscar lugares.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Texto o link del reel'), { target: { value: 'https://www.instagram.com/reel/AbC/' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar lugares' }));
    await screen.findByText('Encontré 2. Destildá los que no quieras y guardá.');
    expect((pedidosIA[0] as { prompt: string }).prompt).toMatch(/no podés abrirlo/);
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Guardar seleccionados' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Guardar seleccionados' })).toBeNull());
    expect(await screen.findByRole('button', { name: /Hotel raro/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Lago Escondido/ })).toBeNull();
    expect(regiones()).toContain('A confirmar');
  });

  it('errores de la IA con los textos de la v1', async () => {
    respuestaIA = () => new Response(JSON.stringify({ code: 'ia_no_autorizada' }), { status: 403 });
    abrirNube();
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Desde texto' }));
    fireEvent.change(screen.getByLabelText('Texto o link del reel'), { target: { value: 'cabaña en Merlo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar lugares' }));
    await screen.findByText('La IA no está activa para tu código. Mirá Cuentas.');
    respuestaIA = ok([]);
    fireEvent.click(screen.getByRole('button', { name: 'Buscar lugares' }));
    await screen.findByText('No encontré lugares claros. Probá con otra captura o cargalo a mano.');
  });

  it('Preguntar sin código: apagado y explicado', async () => {
    localStorage.removeItem('ruta2027_clave');
    vi.stubGlobal('fetch', async (ruta: RequestInfo | URL) => {
      if (String(ruta) === '/api/estado') return new Response(JSON.stringify({ ia: true }), { status: 200 });
      return respuestaIA();
    });
    localStorage.setItem('ruta2027', JSON.stringify(DOCS));
    render(
      <MemoryRouter initialEntries={['/lugares']}>
        <App />
      </MemoryRouter>
    );
    // Sin código no hay IA (como la v1): el botón queda apagado y lo explica.
    expect(screen.getByText('Requiere tu código con la IA activada (Cuentas).')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Preguntar' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('Preguntar con IA activa', async () => {
    respuestaIA = ok({ respuesta: 'Tenés un lago.', ids: ['p1', 'inventado'] });
    // con código: los datos vienen del Worker simulado; se carga uno antes.
    await act(async () => {
      await fetch('/api/datos/p1', {
        method: 'PUT',
        headers: { authorization: 'Clave ' + CLAVE },
        body: JSON.stringify({ id: 'p1', kind: 'place', nombre: 'Lago Verde', region: 'Patagonia', tipo: 'naturaleza' }),
      });
    });
    abrirNube();
    await screen.findByRole('button', { name: /Lago Verde/ });
    await waitFor(() => expect((screen.getByRole('button', { name: 'Preguntar' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.change(screen.getByLabelText('Preguntale a tus guardados'), { target: { value: 'lagos' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preguntar' }));
    await screen.findByText('Tenés un lago.');
    expect(screen.getAllByRole('button', { name: /Lago Verde/ })).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar respuesta' }));
    expect(screen.queryByText('Tenés un lago.')).toBeNull();
    // una respuesta rara de la IA (objeto, ids repetidos) no rompe la pantalla
    respuestaIA = ok({ respuesta: { x: 1 }, ids: ['p1', 'p1', 7] });
    fireEvent.change(screen.getByLabelText('Preguntale a tus guardados'), { target: { value: 'lagos' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preguntar' }));
    await screen.findByText('No encontré nada sobre eso en tus guardados.');
    expect(screen.getAllByRole('button', { name: /Lago Verde/ })).toHaveLength(2);
  });
});
