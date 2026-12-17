// Pantalla Planear (spec docs/specs/fase-6.md, criterio 2): formulario, calendario y ranking. Sin Worker.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';
import dorado from '@/lib/planear/fixtures/evaluar-v1.json';

const abrir = () =>
  render(
    <MemoryRouter initialEntries={['/planear']}>
      <App />
    </MemoryRouter>
  );
const plan = () => JSON.parse(localStorage.getItem('ruta2027_plan') || '{}');

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Planear', () => {
  it('un finde largo elige las fechas, mueve el calendario y se guarda', () => {
    abrir();
    expect(screen.getByText('Elegí un finde largo o tocá dos días en el calendario.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Malvinas/ }));
    expect(screen.getByText('vie 2/4 al dom 4/4: 2 noches')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'abril 2027' })).toBeTruthy();
    expect(plan()).toMatchObject({ desde: '2027-04-02', hasta: '2027-04-04', mes: 3 });
    expect(screen.getByRole('button', { name: '2 de abril, Malvinas' }).className).toBe('day fer edge');
  });

  it('dos toques en el calendario arman el rango; meses con sus límites', () => {
    abrir();
    expect((screen.getByRole('button', { name: 'Mes anterior' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '10 de enero' }));
    expect(screen.getByText('Desde dom 10/1. Tocá el día de vuelta.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '13 de enero' }));
    expect(screen.getByText('dom 10/1 al mié 13/1: 3 noches')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(screen.getByRole('heading', { name: 'febrero 2027' })).toBeTruthy();
  });

  it('presupuesto: solo números, por persona y por noche; Limpiar todo conserva las zonas descartadas', () => {
    localStorage.setItem('ruta2027_plan', JSON.stringify({ desde: '2027-04-02', hasta: '2027-04-04', excl: ['p:Salta'] }));
    abrir();
    fireEvent.change(screen.getByLabelText('Presupuesto'), { target: { value: '800.000$' } });
    expect(plan().monto).toBe('800000');
    expect(screen.getByText(/por persona, ARS .* por noche/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver a incluir Salta (provincia)' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar todo' }));
    expect(plan()).toMatchObject({ monto: '', desde: '', excl: ['p:Salta'] });
  });

  it('el ranking muestra las bases en el orden de la v1 con sus totales', () => {
    const c = dorado.casos[0];
    localStorage.setItem('ruta2027', JSON.stringify(dorado.places));
    localStorage.setItem('ruta2027_geo', JSON.stringify(c.geo));
    localStorage.setItem('ruta2027_plan', JSON.stringify(c.plan));
    abrir();
    const titulos = screen.getAllByRole('heading', { level: 3 }).map(h => h.textContent).filter(t => /^\d\./.test(t || ''));
    expect(titulos).toEqual(c.esperado.viables.map((v, i) => `${i + 1}. ${v.nombre}`));
    const primera = screen.getAllByRole('table')[0];
    expect(within(primera).getByText(`ARS ${Math.round(c.esperado.viables[0].total).toLocaleString('es-AR')}`)).toBeTruthy();
    expect(screen.getAllByText('Entra').length).toBeGreaterThan(0);
  });

  it('sin salida ni fechas pide completarlas', () => {
    abrir();
    expect(screen.getByText('Completá desde dónde salen y las fechas para comparar destinos.')).toBeTruthy();
  });
});
