'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePlan } from '@/lib/store/usePlan';
import {
  parse,
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameDay,
  isWithinInterval,
  isSameMonth,
} from 'date-fns';
import { es } from 'date-fns/locale';

const FERIADOS_2027 = new Map<
  string,
  { nombre: string; tipo: 'feriado' | 'no-laborable' | 'puente' }
>([
  ['2027-01-01', { nombre: 'Año Nuevo', tipo: 'feriado' }],
  ['2027-02-08', { nombre: 'Carnaval', tipo: 'feriado' }],
  ['2027-02-09', { nombre: 'Carnaval', tipo: 'feriado' }],
  ['2027-03-24', { nombre: 'Día de la Memoria', tipo: 'feriado' }],
  ['2027-03-25', { nombre: 'Jueves Santo', tipo: 'no-laborable' }],
  ['2027-03-26', { nombre: 'Viernes Santo', tipo: 'feriado' }],
  ['2027-04-02', { nombre: 'Malvinas', tipo: 'feriado' }],
  ['2027-05-01', { nombre: 'Día del Trabajador', tipo: 'feriado' }],
  ['2027-05-25', { nombre: 'Revolución de Mayo', tipo: 'feriado' }],
  ['2027-06-20', { nombre: 'Paso a la Inmortalidad de Belgrano', tipo: 'feriado' }],
  ['2027-06-21', { nombre: 'Güemes (trasladado)', tipo: 'feriado' }],
  ['2027-07-09', { nombre: 'Día de la Independencia', tipo: 'feriado' }],
  ['2027-08-16', { nombre: 'San Martín (trasladado)', tipo: 'feriado' }],
  ['2027-10-11', { nombre: 'Diversidad Cultural (trasladado)', tipo: 'feriado' }],
  ['2027-11-20', { nombre: 'Soberanía Nacional', tipo: 'puente' }],
  ['2027-12-08', { nombre: 'Inmaculada Concepción', tipo: 'feriado' }],
  ['2027-12-25', { nombre: 'Navidad', tipo: 'feriado' }],
]);

const FINDES_LARGOS = [
  { desde: '2027-01-01', hasta: '2027-01-03', nombre: 'Año Nuevo' },
  { desde: '2027-02-06', hasta: '2027-02-09', nombre: 'Carnaval' },
  { desde: '2027-03-24', hasta: '2027-03-28', nombre: 'Semana Santa' },
  { desde: '2027-04-02', hasta: '2027-04-04', nombre: 'Malvinas' },
  { desde: '2027-06-19', hasta: '2027-06-21', nombre: 'Belgrano y Güemes' },
  { desde: '2027-07-09', hasta: '2027-07-11', nombre: '9 de Julio' },
  { desde: '2027-08-14', hasta: '2027-08-16', nombre: 'San Martín' },
  { desde: '2027-10-09', hasta: '2027-10-11', nombre: 'Diversidad Cultural' },
  { desde: '2027-11-20', hasta: '2027-11-22', nombre: 'Soberanía (a confirmar)' },
];

export function Calendar() {
  const { mes, setPlan, desde, hasta, zonas } = usePlan();
  const [viewMonth, setViewMonth] = useState(() => new Date(2027, mes, 1));

  const currentMonth = viewMonth.getMonth();
  const currentYear = viewMonth.getFullYear();
  const firstDay = startOfMonth(viewMonth);
  const lastDay = endOfMonth(viewMonth);
  const startCal = startOfWeek(firstDay, { weekStartsOn: 1 });
  const endCal = endOfWeek(lastDay, { weekStartsOn: 1 });

  const dias = [];
  let day = startCal;
  while (day <= endCal) {
    dias.push(new Date(day));
    day = addDays(day, 1);
  }

  const isFindeLargo = (date: Date) => {
    const iso = format(date, 'yyyy-MM-dd');
    return FINDES_LARGOS.some(f => iso >= f.desde && iso <= f.hasta);
  };

  const getFeriado = (date: Date) => FERIADOS_2027.get(format(date, 'yyyy-MM-dd'));

  const inRange = (date: Date) => {
    if (!desde || !hasta) return false;
    const d = format(date, 'yyyy-MM-dd');
    return d >= desde && d <= hasta;
  };
  const isStart = (date: Date) => desde && isSameDay(date, parse(desde, 'yyyy-MM-dd', new Date()));
  const isEnd = (date: Date) => hasta && isSameDay(date, parse(hasta, 'yyyy-MM-dd', new Date()));

  const handleClick = (date: Date) => {
    if (date < new Date(2027, 0, 1) || date > new Date(2027, 11, 31)) return;
    const iso = format(date, 'yyyy-MM-dd');
    if (!desde || hasta) {
      setPlan('desde', iso);
      setPlan('hasta', '');
    } else if (iso < desde) {
      setPlan('desde', iso);
    } else {
      setPlan('hasta', iso);
    }
    setViewMonth(date);
  };

  const monthName = format(viewMonth, 'LLLL yyyy', { locale: es });

  return (
    <div className="border-line border-t pt-4">
      <div className="mb-2 flex items-center justify-between">
        <button
          onClick={() => setViewMonth(subMonths(viewMonth, 1))}
          className="hover:bg-card2 rounded p-1"
          aria-label="Mes anterior"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h3 className="font-display text-lg capitalize">{monthName}</h3>
        <button
          onClick={() => setViewMonth(addMonths(viewMonth, 1))}
          className="hover:bg-card2 rounded p-1"
          aria-label="Mes siguiente"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-sm">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => (
          <span key={d} className="text-muted py-1 font-bold">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {dias.map(d => {
          const iso = format(d, 'yyyy-MM-dd');
          const feriado = getFeriado(d);
          const finde = isFindeLargo(d);
          const today = isSameDay(d, new Date());
          const otherMonth = !isSameMonth(d, viewMonth);
          const inR = inRange(d);
          const start = isStart(d);
          const end = isEnd(d);

          let bg = otherMonth ? 'bg-transparent text-muted/50' : 'bg-card hover:bg-card2';
          if (inR) bg = 'bg-ruta/20';
          if (start || end) bg = 'bg-ruta font-bold';
          if (feriado?.tipo === 'feriado') bg += ' border-2 border-ruta';
          else if (feriado?.tipo === 'no-laborable') bg += ' border-2 border-violet';
          else if (feriado?.tipo === 'puente') bg += ' border-2 border-amarillo';
          if (finde) bg += ' ring-2 ring-ruta/50';

          return (
            <button
              key={iso}
              onClick={() => handleClick(d)}
              disabled={otherMonth}
              className={`aspect-square rounded-lg text-xs transition ${bg} relative`}
              aria-label={`${format(d, "d 'de' MMMM", { locale: es })}${feriado ? ` — ${feriado.nombre}` : ''}${finde ? ' (finde largo)' : ''}`}
            >
              {d.getDate()}
              {feriado && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px]">
                  {feriado.nombre}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-muted mt-2 text-center text-xs">
        {desde && !hasta
          ? `Desde ${format(parse(desde, 'yyyy-MM-dd', new Date()), "d 'de' MMMM", { locale: es })}. Tocá el día de vuelta.`
          : desde && hasta
            ? `${format(parse(desde, 'yyyy-MM-dd', new Date()), "d 'de' MMMM", { locale: es })} – ${format(parse(hasta, 'yyyy-MM-dd', new Date()), "d 'de' MMMM", { locale: es })}`
            : 'Elegí un finde largo o tocá dos días.'}
      </p>
    </div>
  );
}
