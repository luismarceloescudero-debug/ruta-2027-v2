import { describe, it, expect, beforeEach, vi } from 'vitest';
import { usePlaces } from './usePlaces';

describe('Store - usePlaces', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    // re-import para resetear store
    const mod = await import('./usePlaces');
    mod.usePlaces.getState().setPlaces([]);
  });

  it('upsert agrega y actualiza', async () => {
    const { upsert, places } = await import('./usePlaces');
    upsert({
      id: 'p1',
      kind: 'place',
      createdAt: 1,
      fuente: 'Manual',
      nombre: 'Test',
      localidad: 'A',
      provincia: 'B',
      region: 'Patagonia',
      tipo: 'alojamiento',
      estado: 'quiero',
      precio: '',
      nota: '',
      link: '',
      confirmar: false,
    });
    expect(places).toHaveLength(1);
    upsert({ ...places[0], nombre: 'Test 2' });
    expect(places).toHaveLength(1);
    expect(places[0].nombre).toBe('Test 2');
  });

  it('remove elimina', async () => {
    const { remove, places } = await import('./usePlaces');
    remove('p1');
    expect(places).toHaveLength(0);
  });

  it('persist funciona en localStorage', async () => {
    const { upsert, setPlaces } = await import('./usePlaces');
    upsert({
      id: 'p2',
      kind: 'place',
      createdAt: 2,
      fuente: 'Manual',
      nombre: 'Persist',
      localidad: 'C',
      provincia: 'D',
      region: 'Cuyo',
      tipo: 'tip',
      estado: 'quiero',
      precio: '',
      nota: '',
      link: '',
      confirmar: false,
    });
    // nuevo store instance
    const mod2 = await import('./usePlaces');
    expect(mod2.usePlaces.getState().places).toHaveLength(1);
  });
});
