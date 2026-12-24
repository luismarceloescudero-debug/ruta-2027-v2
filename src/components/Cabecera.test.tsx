// Cabecera de la v1 (ruta-2027/index.html: <header class="hero">, render() y applyTheme), fase 9.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';

const DOCS = [
  { id: 'a', kind: 'place', nombre: 'Uno', tipo: 'naturaleza', region: 'Cuyo' },
  { id: 'b', kind: 'place', nombre: 'Dos', tipo: 'naturaleza', region: 'Patagonia' },
  { id: 'c', kind: 'place', nombre: 'Tres', tipo: 'naturaleza' },
  { id: 't', kind: 'place', nombre: 'Truco', tipo: 'tip', region: 'NOA' },
  { id: 'v', kind: 'trip', nombre: 'Finde', fechaIni: '2027-01-10', fechaFin: '2027-01-12' },
];
function abrir() {
  localStorage.setItem('ruta2027', JSON.stringify(DOCS));
  return render(
    <MemoryRouter initialEntries={['/lugares']}>
      <App />
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new TypeError('sin red')))
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Cabecera', () => {
  it('muestra el título y los totales como la v1: lugares sin tips, regiones (sin región = «A confirmar») y viajes', () => {
    abrir();
    const hero = screen.getByRole('banner');
    expect(within(hero).getByRole('heading', { level: 1 }).textContent).toBe('27Ruta 2027');
    expect(
      within(hero).getByText('Tus escapadas guardadas, listas para convertirse en viaje.')
    ).toBeTruthy();
    const stats = [...hero.querySelectorAll('.stats > div')].map(d => d.textContent);
    expect(stats).toEqual(['3lugares', '3regiones', '1viajes']);
  });

  it('el botón de tema pasa Automático → Claro → Oscuro → Automático y lo guarda', () => {
    abrir();
    const b = () => screen.getByRole('button', { name: /^Tema:/ });
    expect(b().getAttribute('aria-label')).toBe('Tema: Automático. Tocá para cambiar');
    fireEvent.click(b());
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('ruta2027_theme')).toBe('light');
    expect(b().textContent).toBe('Claro');
    fireEvent.click(b());
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.click(b());
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem('ruta2027_theme')).toBe('auto');
    expect(b().getAttribute('aria-label')).toBe('Tema: Automático. Tocá para cambiar');
  });

  it('arranca con el tema guardado', () => {
    localStorage.setItem('ruta2027_theme', 'dark');
    localStorage.setItem('ruta2027', '[]');
    render(
      <MemoryRouter initialEntries={['/lugares']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /^Tema:/ }).textContent).toBe('Oscuro');
  });
});
