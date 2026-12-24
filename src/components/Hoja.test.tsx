// Hoja (fase 9, auditoría de accesibilidad): el diálogo toma su nombre del título de adentro.
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Hoja } from './Hoja';

afterEach(cleanup);

describe('Hoja', () => {
  it('el diálogo se llama como su primer título', () => {
    render(
      <Hoja onCerrar={() => {}}>
        <h2>Nuevo viaje</h2>
      </Hoja>
    );
    expect(screen.getByRole('dialog', { name: 'Nuevo viaje' })).toBeTruthy();
  });
  it('si cambia el contenido (ficha → editar), cambia el nombre', () => {
    const { rerender } = render(
      <Hoja onCerrar={() => {}}>
        <h2>Ficha</h2>
      </Hoja>
    );
    rerender(
      <Hoja onCerrar={() => {}}>
        <h2>Editar lugar</h2>
      </Hoja>
    );
    expect(screen.getByRole('dialog', { name: 'Editar lugar' })).toBeTruthy();
  });
  it('sin título, se llama «Detalle»', () => {
    render(
      <Hoja onCerrar={() => {}}>
        <p>algo</p>
      </Hoja>
    );
    expect(screen.getByRole('dialog', { name: 'Detalle' })).toBeTruthy();
  });
});
