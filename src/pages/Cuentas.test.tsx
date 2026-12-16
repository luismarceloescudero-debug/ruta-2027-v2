import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Cuentas } from './Cuentas';
import { DatosProvider } from '@/lib/DatosContext';
import { workerFalso } from '@/test/workerFalso';
import * as navegador from '@/lib/navegador';

vi.mock('@/lib/navegador', () => ({ recargar: vi.fn(), descargar: vi.fn() }));

const lugar = (id: string, cuenta: string, extra = {}) => ({
  id,
  kind: 'place',
  nombre: id,
  cuenta,
  tipo: 'naturaleza',
  region: 'Cuyo',
  ...extra,
});
let w: ReturnType<typeof workerFalso>;

function abrir(docs: unknown[] = []) {
  localStorage.setItem('ruta2027', JSON.stringify(docs));
  return render(
    <MemoryRouter>
      <DatosProvider>
        <Cuentas />
      </DatosProvider>
    </MemoryRouter>
  );
}

const abrirSinDatos = () =>
  render(
    <MemoryRouter>
      <DatosProvider>
        <Cuentas />
      </DatosProvider>
    </MemoryRouter>
  );

beforeEach(() => {
  localStorage.clear();
  w = workerFalso();
  vi.stubGlobal('fetch', vi.fn(w.fetch));
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Cuentas', () => {
  it('sin cuentas muestra el vacío de la v1, la copia de seguridad y tus dispositivos', () => {
    abrir();
    expect(screen.getByText('Sin cuentas todavía')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Copia de seguridad' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Tus dispositivos' })).toBeTruthy();
  });

  it('lista las cuentas que más guardás con link seguro a Instagram', () => {
    abrir([
      lugar('p_1', 'viajera'),
      lugar('p_2', 'viajera', { region: 'Patagonia' }),
      lugar('p_3', 'otro', { tipo: 'tip' }),
    ]);
    const link = screen.getByRole('link', { name: '@viajera' });
    expect(link.getAttribute('href')).toBe('https://www.instagram.com/viajera/');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(screen.getByText('2 guardados')).toBeTruthy();
    expect(screen.getByText('Tips de viaje')).toBeTruthy();
  });

  it('exportar arma el mismo JSON que la v1', () => {
    const docs = [lugar('p_1', 'a'), { id: 't_1', kind: 'trip', nombre: 'Finde' }];
    abrir(docs);
    fireEvent.click(screen.getByRole('button', { name: 'Exportar' }));
    const [nombre, texto] = vi.mocked(navegador.descargar).mock.calls[0];
    expect(nombre).toMatch(/^ruta2027-\d{4}-\d{2}-\d{2}\.json$/);
    const o = JSON.parse(texto);
    expect(o).toMatchObject({ app: 'ruta2027', v: 1, docs });
    expect(screen.getByText('Exportados: 2.')).toBeTruthy();
  });

  it('importar suma lo válido y cuenta lo ignorado', async () => {
    abrir();
    const archivo = new File(
      [
        JSON.stringify({
          docs: [lugar('p_9', 'nueva'), { kind: 'place', id: 'a/b' }, { kind: 'geo', id: 'g' }],
        }),
      ],
      'copia.json',
      { type: 'application/json' }
    );
    fireEvent.change(screen.getByLabelText('Archivo de copia'), { target: { files: [archivo] } });
    await screen.findByText('Importado: 1. 1 ignorado (formato inválido).');
    expect(JSON.parse(localStorage.getItem('ruta2027')!)).toHaveLength(1);
    expect(screen.getByRole('link', { name: '@nueva' })).toBeTruthy();
  });

  it('importar un archivo que no es copia avisa y no guarda', async () => {
    abrir();
    const archivo = new File(['hola'], 'x.json');
    fireEvent.change(screen.getByLabelText('Archivo de copia'), { target: { files: [archivo] } });
    await screen.findByText('Ese archivo no es una copia de Ruta 2027.');
  });

  it('crear código lo guarda y sube los datos de este dispositivo', async () => {
    abrir([lugar('p_1', 'a')]);
    fireEvent.click(screen.getByRole('button', { name: 'Crear código' }));
    await waitFor(() => expect(navegador.recargar).toHaveBeenCalled());
    const c = localStorage.getItem('ruta2027_clave')!;
    expect(c).toMatch(/^[A-Z2-7]{26}$/);
    expect([...w.base.get(c)!.keys()]).toEqual(['p_1']);
  });

  it('usar un código normaliza espacios y minúsculas; uno inválido no se guarda', async () => {
    abrir();
    const campo = screen.getByLabelText('¿Ya tenés uno?');
    fireEvent.change(campo, { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Usar código' }));
    expect(screen.getByText('Ese código no es válido: son 26 letras y números.')).toBeTruthy();
    expect(localStorage.getItem('ruta2027_clave')).toBeNull();
    fireEvent.change(campo, { target: { value: 'abcd efgh ijkl mnop qrst uvwx yz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Usar código' }));
    await waitFor(() => expect(navegador.recargar).toHaveBeenCalled());
    expect(localStorage.getItem('ruta2027_clave')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  });

  it('con código muestra con cuál sincroniza y deja dejar de sincronizar', async () => {
    localStorage.setItem('ruta2027_clave', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    abrirSinDatos();
    const sec = screen.getByRole('heading', { name: 'Tus dispositivos' }).parentElement!;
    expect(within(sec).getByText('ABCD EFGH IJKL MNOP QRST UVWX YZ')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dejar de sincronizar acá' }));
    expect(localStorage.getItem('ruta2027_clave')).toBeNull();
    expect(navegador.recargar).toHaveBeenCalled();
  });
  it('si falla la subida, vuelve atrás: borra el código y avisa el tope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ code: 'tope_escrituras' }), { status: 429 }))
    );
    abrir([lugar('p_1', 'a'), { id: 't_1', kind: 'trip', nombre: 'Finde' }]);
    fireEvent.click(screen.getByRole('button', { name: 'Crear código' }));
    await screen.findByText('Llegaste al tope de guardados de hoy. Probá mañana.');
    expect(localStorage.getItem('ruta2027_clave')).toBeNull();
    expect(navegador.recargar).not.toHaveBeenCalled();
  });

  it('usar un código sube lugares y viajes de este dispositivo', async () => {
    abrir([lugar('p_1', 'a'), { id: 't_1', kind: 'trip', nombre: 'Finde' }]);
    fireEvent.change(screen.getByLabelText('¿Ya tenés uno?'), {
      target: { value: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Usar código' }));
    await waitFor(() => expect(navegador.recargar).toHaveBeenCalled());
    expect([...w.base.get('ABCDEFGHIJKLMNOPQRSTUVWXYZ')!.keys()].sort()).toEqual(['p_1', 't_1']);
  });

  it('en la nube sin red avisa el corte, no el modo local', async () => {
    localStorage.setItem('ruta2027_clave', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('sin red');
      })
    );
    abrirSinDatos();
    await screen.findByText(/Se cortó la conexión con tus datos/);
    expect(screen.queryByText(/Modo local/)).toBeNull();
  });
});
