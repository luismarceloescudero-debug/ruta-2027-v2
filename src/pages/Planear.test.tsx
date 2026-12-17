// Pantalla Planear (spec docs/specs/fase-6.md, criterio 2): formulario, calendario y ranking. Sin Worker.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Planear', () => {
  it('un finde largo elige las fechas, mueve el calendario y se guarda', () => {
    abrir();
    expect(screen.getByText('Elegí un finde largo o tocá dos días en el calendario.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Malvinas/ }));
    expect(screen.getByText('vie 2/4 al dom 4/4: 2 noches')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'abril 2027' })).toBeTruthy();
    expect(plan()).toMatchObject({ desde: '2027-04-02', hasta: '2027-04-04', mes: 3 });
    expect(screen.getByRole('button', { name: '2 de abril, Malvinas' }).className).toBe(
      'day fer edge'
    );
  });

  it('dos toques en el calendario arman el rango; meses con sus límites', () => {
    abrir();
    expect(
      (screen.getByRole('button', { name: 'Mes anterior' }) as HTMLButtonElement).disabled
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '10 de enero' }));
    expect(screen.getByText('Desde dom 10/1. Tocá el día de vuelta.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '13 de enero' }));
    expect(screen.getByText('dom 10/1 al mié 13/1: 3 noches')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(screen.getByRole('heading', { name: 'febrero 2027' })).toBeTruthy();
  });

  it('presupuesto: solo números, por persona y por noche; Limpiar todo conserva las zonas descartadas', () => {
    localStorage.setItem(
      'ruta2027_plan',
      JSON.stringify({ desde: '2027-04-02', hasta: '2027-04-04', excl: ['p:Salta'] })
    );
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
    const titulos = screen
      .getAllByRole('heading', { level: 3 })
      .map(h => h.textContent)
      .filter(t => /^\d\./.test(t || ''));
    expect(titulos).toEqual(c.esperado.viables.map((v, i) => `${i + 1}. ${v.nombre}`));
    const primera = screen.getAllByRole('table')[0];
    expect(
      within(primera).getByText(
        `ARS ${Math.round(c.esperado.viables[0].total).toLocaleString('es-AR')}`
      )
    ).toBeTruthy();
    expect(screen.getAllByText('Entra').length).toBeGreaterThan(0);
  });

  it('sin salida ni fechas pide completarlas', () => {
    abrir();
    expect(
      screen.getByText('Completá desde dónde salen y las fechas para comparar destinos.')
    ).toBeTruthy();
  });

  it('cambiar un valor de cálculo rehace la comparación y «volver a los valores de partida» lo deshace', () => {
    const c = dorado.casos[0];
    localStorage.setItem('ruta2027', JSON.stringify(dorado.places));
    localStorage.setItem('ruta2027_geo', JSON.stringify(c.geo));
    localStorage.setItem('ruta2027_plan', JSON.stringify(c.plan));
    abrir();
    const total = () =>
      within(screen.getAllByRole('table')[0]).getAllByRole('cell').slice(-1)[0].textContent;
    const antes = total();
    const nafta = screen.getByLabelText('Nafta, ARS por litro');
    fireEvent.change(nafta, { target: { value: '9.000' } });
    fireEvent.blur(nafta);
    expect(plan().prm).toEqual({ nafta: 9000 });
    expect(total()).not.toBe(antes);
    fireEvent.click(screen.getByRole('button', { name: 'Volver a los valores de partida' }));
    expect(plan().prm).toBeNull();
    expect(total()).toBe(antes);
  });

  it('un paso a Chile en julio muestra el aviso alto del paso', () => {
    const c = dorado.casos[1];
    localStorage.setItem('ruta2027', JSON.stringify(dorado.places));
    localStorage.setItem('ruta2027_geo', JSON.stringify(c.geo));
    localStorage.setItem('ruta2027_plan', JSON.stringify(c.plan));
    abrir();
    const santiago = screen
      .getByRole('heading', { level: 3, name: /Santiago/ })
      .closest('.rk') as HTMLElement;
    expect(within(santiago).getByText(/por el paso Cristo Redentor/)).toBeTruthy();
    expect(santiago.querySelector('.al.alto')).toBeTruthy();
    expect(within(santiago).getByText(/Cruce de frontera/)).toBeTruthy();
  });

  it('sin ubicaciones pide ubicar; con la IA (simulada) ubica y aparece el ranking', async () => {
    localStorage.setItem('ruta2027_clave', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    localStorage.setItem(
      'ruta2027_plan',
      JSON.stringify({ salida: 'Mendoza', desde: '2027-04-02', hasta: '2027-04-04' })
    );
    const lugar = {
      id: 'a1',
      kind: 'place',
      tipo: 'alojamiento',
      nombre: 'Cabaña',
      localidad: 'Uspallata',
      provincia: 'Mendoza',
      region: 'Cuyo',
    };
    const pedidos: string[] = [];
    vi.stubGlobal('fetch', async (ruta: RequestInfo | URL, init: RequestInit = {}) => {
      const r = String(ruta);
      pedidos.push((init.method || 'GET') + ' ' + r);
      const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200 });
      if (r === '/api/estado') return json({ ia: true });
      if (r === '/api/datos') return json({ docs: [lugar] });
      if (r === '/api/ia') {
        const prompt = JSON.parse(String(init.body)).prompt as string;
        const lineas = prompt.split('\n').filter(l => /^\d+\|/.test(l));
        return json({
          result: {
            r: lineas.map(l => {
              const [k, loc] = l.split('|');
              return loc === 'Mendoza'
                ? { k, lat: -32.89, lng: -68.83, pais: 'Argentina' }
                : { k, lat: -32.59, lng: -69.35, pais: 'Argentina' };
            }),
          },
        });
      }
      return json({ ok: true });
    });
    abrir();
    const boton = await screen.findByRole('button', { name: 'Ubicar mis lugares' });
    fireEvent.click(boton);
    expect(
      await screen.findByRole('heading', { level: 3, name: '1. Uspallata, Mendoza' })
    ).toBeTruthy();
    expect(pedidos.some(x => x.startsWith('PUT /api/datos/geo_cache'))).toBe(true);
  });
});

describe('Para tus fechas', () => {
  const rec = () => import('@/lib/planear/fixtures/recomendar-v1.json').then(m => m.default);
  it('no aparece hasta que hay presupuestos armados', async () => {
    const R = await rec();
    const c = R.casos[0];
    localStorage.setItem('ruta2027', JSON.stringify(R.places));
    localStorage.setItem('ruta2027_geo', JSON.stringify(c.geo));
    localStorage.setItem('ruta2027_plan', JSON.stringify(c.plan));
    abrir();
    expect(screen.queryByRole('heading', { name: 'Para tus fechas' })).toBeNull();
  });

  it('con presupuestos muestra los 3 destinos de la v1, su cálculo y guarda un peaje', async () => {
    const R = await rec();
    const c = R.casos[0];
    localStorage.setItem('ruta2027', JSON.stringify(R.places));
    localStorage.setItem('ruta2027_geo', JSON.stringify(c.geo));
    localStorage.setItem('ruta2027_plan', JSON.stringify({ ...c.plan, ops: [{}, null, null] }));
    abrir();
    const sec = screen.getByRole('heading', { name: 'Para tus fechas' }).closest('section') as HTMLElement;
    const nombres = within(sec).getAllByRole('heading', { level: 3 }).map(h => h.textContent);
    expect(nombres).toEqual(c.esperado.destinos.map(d => d.nombre));
    expect(within(sec).getAllByText(/Confianza .*: cómo se calculó/).length).toBe(3);
    expect(within(sec).getByText('Para ver precios publicados recientes creá tu código en Cuentas; mientras tanto se usan los que guardaste.')).toBeTruthy();
    const k = c.esperado.destinos[0].peajeKey;
    const campo = sec.querySelector(`[data-peaje="${k}"]`) as HTMLInputElement;
    fireEvent.change(campo, { target: { value: '6.500' } });
    fireEvent.click(sec.querySelector(`[data-peaje-ok="${k}"]`) as HTMLElement);
    expect(plan().peajes[k]).toMatchObject({ valor: 6500 });
    fireEvent.click(within(sec).getAllByRole('button', { name: 'Armar presupuestos con este destino' })[0]);
    expect(plan().foco).toBe(c.esperado.destinos[0].nombre.split(',')[0]);
  });
});

describe('Las 3 opciones con la IA (simulada)', () => {
  it('arma las 3, descarta una zona, exporta y guarda la elegida como viaje', async () => {
    const R = (await import('@/lib/planear/fixtures/recomendar-v1.json')).default;
    const c = R.casos[0];
    localStorage.setItem('ruta2027_clave', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    localStorage.setItem('ruta2027_geo', JSON.stringify(c.geo));
    localStorage.setItem('ruta2027_plan', JSON.stringify(c.plan));
    const pedidos: { r: string; m: string; body: string }[] = [];
    const bases = ['Uspallata, Mendoza', 'San Rafael, Mendoza', 'Merlo, San Luis', 'Potrerillos, Mendoza'];
    let n = 0;
    vi.stubGlobal('fetch', async (ruta: RequestInfo | URL, init: RequestInit = {}) => {
      const r = String(ruta);
      pedidos.push({ r, m: init.method || 'GET', body: String(init.body || '') });
      const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200 });
      if (r === '/api/estado') return json({ ia: true });
      if (r === '/api/datos') return json({ docs: R.places });
      if (r === '/api/ia') {
        const d = bases[n++ % bases.length];
        return json({
          result: {
            titulo: 'Escapada a ' + d, destino: d, resumen: 'Dos frases.', lugares: [R.places[0].id, 'inventado'],
            costos: [{ concepto: 'Nafta', monto: 100000 }, { concepto: 'Alojamiento', monto: 200000 }], total: 300000, moneda: 'ARS', entra: true,
            alojamientos: [{ rol: 'Base', nombre: 'Cabaña', localidad: d, noches: 2, precio_noche: 100000 }], reservas: ['Reservar cabaña'],
          },
        });
      }
      if (r === '/api/web') return json({ resultados: [] });
      return json({ ok: true });
    });
    abrir();
    const go = await screen.findByRole('button', { name: 'Ver 3 presupuestos' });
    await waitFor(() => expect((go as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(go);
    await waitFor(() => expect(document.querySelectorAll('.cmpsel b').length).toBe(3));
    expect(pedidos.filter(p => p.r === '/api/ia').length).toBe(3);
    expect(JSON.parse(pedidos.find(p => p.r === '/api/ia')!.body).prompt).toContain('Planificá UNA escapada');
    expect(screen.getByRole('heading', { level: 2, name: /^Escapada a / })).toBeTruthy();
    expect(screen.getByText('Total estimado')).toBeTruthy();
    expect(plan().ops[0].lugares).toEqual([R.places[0].id]);
    expect(screen.getByRole('button', { name: 'Armar otras 3 opciones' })).toBeTruthy();
    // descartar la localidad base rehace esa opción
    const antes = pedidos.filter(p => p.r === '/api/ia').length;
    const base = plan().ops[0].destino.split(',')[0];
    fireEvent.click(screen.getByRole('button', { name: `Descartar ${base}` }));
    await waitFor(() => expect(pedidos.filter(p => p.r === '/api/ia').length).toBeGreaterThan(antes));
    expect(plan().excl).toContain('l:' + base);
    await waitFor(() => expect((plan().lv || []).some(Boolean)).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar como viaje' }));
    await waitFor(() => expect(pedidos.some(p => p.m === 'PUT' && /^\/api\/datos\/t_/.test(p.r))).toBe(true));
    const viaje = JSON.parse(pedidos.find(p => p.m === 'PUT' && /^\/api\/datos\/t_/.test(p.r))!.body);
    expect(viaje).toMatchObject({ kind: 'trip', checklist: [{ t: 'Reservar cabaña', ok: false }] });
  });
});
