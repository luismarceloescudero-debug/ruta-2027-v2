// Tests de ruta-2027/tests/js/ics.test.js (commit c960582) portados de node:test a Vitest.
import { describe, expect, it } from 'vitest';
import { icsEsc, icsFold, viajeIcs } from './ics';

describe('ics', () => {
  it('viajeIcs arma un VEVENT de dia completo', () => {
    const t = {
      id: 't1',
      nombre: 'Escapada a Bariloche',
      desde: '2027-02-12',
      hasta: '2027-02-15',
      total: '$ 120.000',
      salida: 'CABA',
      alojamientos: [{ rol: 'base', nombre: 'Cabaña', localidad: 'Bariloche', noches: 3 }],
      checklist: [
        { ok: true, t: 'Reservar cabaña' },
        { ok: false, t: 'Comprar viandas' },
      ],
      itinerario: 'Día 1: salida.\nDía 2: lago.',
    };
    const ics = viajeIcs(t) as string;
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(ics).toMatch(/VERSION:2\.0/);
    expect(ics).toMatch(/DTSTART;VALUE=DATE:20270212/);
    expect(ics, 'hasta es exclusivo: un dia despues').toMatch(/DTEND;VALUE=DATE:20270216/);
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z/);
    expect(ics).toMatch(/SUMMARY:Escapada a Bariloche/);
    expect(ics).toMatch(/LOCATION:Bariloche/);
    expect(ics).toMatch(/DESCRIPTION:Escapada armada en Ruta 2027\.\\n\\nTotal estimado/);
    expect(ics).toMatch(/END:VEVENT\r\nEND:VCALENDAR\r\n$/);
  });

  it('viajeIcs sin desde o con fecha mal formada devuelve null', () => {
    expect(viajeIcs(null)).toBe(null);
    expect(viajeIcs({})).toBe(null);
    expect(viajeIcs({ desde: 'no-fecha' })).toBe(null);
  });

  it('viajeIcs escapa resumen y ubicacion y usa la ubicacion de la base', () => {
    const ics = viajeIcs({
      id: 'x',
      nombre: 'Cabaña, Río; Grande',
      desde: '2027-03-01',
      alojamientos: [{ rol: 'base', localidad: 'S.F. del Valle' }],
    }) as string;
    expect(ics).toMatch(/SUMMARY:Cabaña\\, Río\\; Grande/);
    expect(ics).toMatch(/LOCATION:S\.F\. del Valle/);
  });

  it('icsEsc escapa y icsFold dobla sin perder el original', () => {
    expect(icsEsc('a\nb')).toBe('a\\nb');
    expect(icsEsc('a;b,c\\d')).toBe('a\\;b\\,c\\\\d');
    const largo = 'x'.repeat(200);
    expect(icsFold(largo).includes('\r\n ')).toBe(true);
    expect(icsFold(largo).replace(/\r\n /g, '')).toBe(largo);
  });
});
