import { describe, it, expect } from 'vitest';
import { parse, nights, FINDES } from './index';

describe('Núcleo - Calendario 2027', () => {
  it('parse y nights funcionan', () => {
    expect(nights('2027-01-01', '2027-01-03')).toBe(2);
    expect(nights('2027-02-06', '2027-02-09')).toBe(3);
  });

  it('FINDES tiene 9 fines de semana largos', () => {
    expect(FINDES.length).toBe(9);
    expect(FINDES[0][2]).toBe('Año Nuevo');
  });
});
