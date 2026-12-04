import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';

export interface SimDay {
  day: number;
  date: string; // ISO yyyy-MM-dd
  balance: number;
  dailyGain: number;
  tierBase: number;
}

/**
 * Modelo de crecimiento por tramos fijos de $100 (no interés compuesto
 * diario puro). Cada vez que el saldo alcanza tierBase + 100, el tramo
 * sube y la ganancia diaria se recalcula sobre el nuevo tramo — esto
 * puede ocurrir más de una vez el mismo día si el salto es grande.
 *
 * Es la única función que conoce esta matemática: todo lo demás (tabla,
 * gráficas, exportación, consulta puntual) la consume, nunca la repite.
 */
export const MAX_DAYS = 3650;
export const MAX_BALANCE = 1e12;

/** Devuelve menos de `totalDays` filas si se supera MAX_DAYS o MAX_BALANCE. */
export function simulateTiered(initial: number, pct: number, totalDays: number, startDate: Date): SimDay[] {
  let tierBase = initial;
  let dailyGain = tierBase * (pct / 100);
  let balance = initial;
  const days: SimDay[] = [];

  for (let day = 1; day <= Math.min(totalDays, MAX_DAYS); day++) {
    balance += dailyGain;
    if (!(balance <= MAX_BALANCE)) break;

    if (balance >= tierBase + 100) {
      // Salta de una vez casi todos los tramos; el while remata el borde.
      const skip = Math.max(0, Math.floor((balance - tierBase) / 100) - 1);
      tierBase += skip * 100;
      while (balance >= tierBase + 100) tierBase += 100;
      dailyGain = tierBase * (pct / 100);
    }

    days.push({
      day,
      date: format(addDays(startDate, day - 1), 'yyyy-MM-dd'),
      balance: +balance.toFixed(2),
      dailyGain: +dailyGain.toFixed(2),
      tierBase: +tierBase.toFixed(2),
    });
  }

  return days;
}

export function totalDaysBetween(startISO: string, endISO: string): number {
  return differenceInCalendarDays(parseISO(endISO), parseISO(startISO)) + 1;
}
