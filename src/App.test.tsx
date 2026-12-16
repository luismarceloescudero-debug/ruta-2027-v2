import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';

afterEach(cleanup);

function abrir(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>
  );
}

const SECCIONES = ['Planear', 'Lugares', 'Viajes', 'Tips', 'Cuentas'];

describe('rutas de la v2', () => {
  it('/ lleva a /planear', () => {
    abrir('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Planear' })).toBeTruthy();
  });

  it.each(SECCIONES)('/%s muestra su página', nombre => {
    abrir('/' + nombre.toLowerCase());
    expect(screen.getByRole('heading', { level: 1, name: nombre })).toBeTruthy();
  });

  it('una ruta desconocida da 404 con link para volver', () => {
    abrir('/no-existe');
    expect(screen.getByRole('heading', { level: 1, name: /no encontrada/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /volver/i }).getAttribute('href')).toBe('/planear');
  });
});

describe('navegación inferior', () => {
  it('tiene las 5 secciones de la v1 en orden y marca la actual', () => {
    abrir('/viajes');
    const nav = screen.getByRole('navigation', { name: 'Secciones' });
    const links = within(nav).getAllByRole('link');
    expect(links.map(l => l.textContent)).toEqual(SECCIONES);
    const actual = links.filter(l => l.getAttribute('aria-current') === 'page');
    expect(actual.map(l => l.textContent)).toEqual(['Viajes']);
  });
});
