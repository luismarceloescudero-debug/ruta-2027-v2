// Pantalla Viajes (spec docs/specs/fase-7.md). Modo local: nunca el Worker real, ni OSRM ni Nominatim.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';
import oraculo from '@/lib/viajes/fixtures/ruta-v1.json';

const LUGARES = [
  {
    id: 'a',
    kind: 'place',
    nombre: 'Lago Traful',
    tipo: 'naturaleza',
    region: 'Patagonia',
    provincia: 'Neuquén',
  },
  { id: 'b', kind: 'place', nombre: 'Bodega', tipo: 'experiencia', region: 'Cuyo' },
];
const ej = oraculo.casos[0].resultado as Record<string, unknown>;
const VIAJE = {
  id: 't_1',
  kind: 'trip',
  nombre: 'Traful por Chile',
  desde: '2027-02-12',
  hasta: '2027-02-16',
  ruta: ej.ruta,
  rutaInfo: ej.rutaInfo,
  alojamientos: ej.alojamientos,
  total: 'ARS 1.084.415',
  checklist: [{ t: 'Reservar cabaña', ok: false }],
  lugares: ['a'],
  precios: [
    { f: '2027-01-01', total: 1000000, cur: 'ARS' },
    { f: '2027-01-10', total: 900000, cur: 'ARS' },
  ],
};
function abrir(docs: unknown[]) {
  localStorage.setItem('ruta2027', JSON.stringify(docs));
  return render(
    <MemoryRouter initialEntries={['/viajes']}>
      <App />
    </MemoryRouter>
  );
}
const guardados = () =>
  JSON.parse(localStorage.getItem('ruta2027') || '[]') as Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
const viaje = () => guardados().find(d => d.id === 't_1')!;

let bajados: { nombre: string; tipo: string; texto: Promise<string> }[] = [];
beforeEach(() => {
  localStorage.clear();
  bajados = [];
  // sin red: Leaflet, OSRM, estaciones y el estado de la IA fallan rápido (queda el mapa de Google)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('sin red en tests');
    })
  );
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: (b: Blob) => {
        bajados.push({
          nombre: '',
          tipo: b.type,
          texto: new Promise<string>(ok => {
            const r = new FileReader();
            r.onload = () => ok(String(r.result));
            r.readAsText(b);
          }),
        });
        return 'blob:x';
      },
      revokeObjectURL: () => {},
    })
  );
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    bajados[bajados.length - 1].nombre = this.download;
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Viajes', () => {
  it('sin viajes invita a crear uno; el botón dice «Nuevo viaje»', () => {
    abrir(LUGARES);
    expect(screen.getByText('Ningún viaje armado')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Nuevo viaje' })).toBeTruthy();
  });

  it('crear un viaje con nombre, fechas y un lugar lo guarda y abre su ficha', async () => {
    abrir(LUGARES);
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo viaje' }));
    fireEvent.change(screen.getByLabelText('Nombre del viaje'), { target: { value: 'Escapada' } });
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2027-03-24' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2027-03-28' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Lago Traful/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear viaje' }));
    await waitFor(() => expect(guardados().some(d => d.kind === 'trip')).toBe(true));
    const t = guardados().find(d => d.kind === 'trip')!;
    expect(t).toMatchObject({
      nombre: 'Escapada',
      desde: '2027-03-24',
      hasta: '2027-03-28',
      lugares: ['a'],
    });
    expect(await screen.findByRole('heading', { level: 2, name: 'Escapada' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Descargar .ics' })).toBeTruthy();
  });

  it('la tarjeta muestra fechas, total, reservas y la baja de precio', () => {
    abrir([...LUGARES, VIAJE]);
    const b = screen.getByRole('button', { name: /Traful por Chile/ });
    expect(b.textContent).toContain('12/2/2027 al 16/2/2027');
    expect(b.textContent).toContain('total estimado ARS 1.084.415');
    expect(b.textContent).toContain('Reservas: 0 de 1 hechas');
    expect(b.textContent).toContain('Bajó 10%');
  });

  it('ficha: marcar una reserva, cargar un gasto, anotar un precio y bajar GPX e ICS', async () => {
    abrir([...LUGARES, VIAJE]);
    fireEvent.click(screen.getByRole('button', { name: /Traful por Chile/ }));
    const hoja = within(screen.getByRole('dialog'));
    // ruta y alojamientos del viaje
    expect(hoja.getByText('Dónde dormir')).toBeTruthy();
    expect(hoja.getByText(/Kilómetros y horas por caminos reales/)).toBeTruthy();
    expect(hoja.getByRole('link', { name: 'Iniciar viaje' }).getAttribute('href')).toMatch(
      /^https:\/\/www\.google\.com\/maps\/dir\//
    );
    // reserva
    fireEvent.click(hoja.getByRole('checkbox', { name: 'Reservar cabaña' }));
    await waitFor(() => expect(viaje().checklist[0].ok).toBe(true));
    // gasto
    fireEvent.change(hoja.getByLabelText('Monto'), { target: { value: '52.000' } });
    fireEvent.change(hoja.getByLabelText('Litros'), { target: { value: '24,3' } });
    fireEvent.click(hoja.getByRole('button', { name: 'Agregar gasto' }));
    await waitFor(() => expect(viaje().gastos).toHaveLength(1));
    expect(viaje().gastos[0]).toMatchObject({
      rubro: 'nafta',
      monto: 52000,
      litros: 24.3,
      moneda: 'ARS',
    });
    expect(await hoja.findByText(/Total gastado: ARS 52\.000/)).toBeTruthy();
    // gasto inválido
    fireEvent.click(hoja.getByRole('button', { name: 'Agregar gasto' }));
    expect(hoja.getByText('Poné un monto mayor que 0.')).toBeTruthy();
    // precio
    fireEvent.change(hoja.getByLabelText('Total que cotizaste hoy'), {
      target: { value: '950.000' },
    });
    fireEvent.click(hoja.getByRole('button', { name: 'Anotar' }));
    await waitFor(() => expect(viaje().precios).toHaveLength(3));
    // GPX e ICS
    fireEvent.click(hoja.getByRole('button', { name: 'Descargar GPX' }));
    fireEvent.click(hoja.getByRole('button', { name: 'Descargar .ics' }));
    expect(bajados.map(b => b.nombre)).toEqual(['traful-por-chile.gpx', 'traful-por-chile.ics']);
    expect(bajados[0].tipo).toMatch(/gpx/);
    expect(await bajados[0].texto).toMatch(/<gpx[\s\S]*<\/gpx>/);
    expect(await bajados[1].texto).toMatch(
      /^BEGIN:VCALENDAR\r\n[\s\S]*DTSTART;VALUE=DATE:20270212[\s\S]*END:VCALENDAR\r\n$/
    );
  });

  it('km del odómetro y un gasto a la vez: no se pisan (revisión)', async () => {
    abrir([...LUGARES, VIAJE]);
    fireEvent.click(screen.getByRole('button', { name: /Traful por Chile/ }));
    const hoja = within(screen.getByRole('dialog'));
    fireEvent.change(hoja.getByLabelText('Kilómetros recorridos'), { target: { value: '700' } });
    fireEvent.change(hoja.getByLabelText('Monto'), { target: { value: '15000' } });
    fireEvent.blur(hoja.getByLabelText('Kilómetros recorridos'));
    fireEvent.click(hoja.getByRole('button', { name: 'Agregar gasto' }));
    await waitFor(() => expect(viaje().gastos).toHaveLength(1));
    expect(viaje().kmReal).toBe(700);
  });

  it('eliminar pide doble toque', async () => {
    abrir([...LUGARES, VIAJE]);
    fireEvent.click(screen.getByRole('button', { name: /Traful por Chile/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(viaje()).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tocá de nuevo para eliminar' }));
    await waitFor(() => expect(guardados().some(d => d.id === 't_1')).toBe(false));
  });
});
