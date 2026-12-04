import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import type { EvolutionRecord } from '../../store/useEvolutionPlanStore';
import type { SimDay } from './simulateTiered';

/* Lecturas derivadas de la simulación. La matemática vive en simulateTiered.ts. */

export function money(n: number) {
  const abs = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? '-' : ''}$${abs}`;
}

export function signedMoney(n: number) {
  return `${n > 0 ? '+' : ''}${money(n)}`;
}

const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});
export const compactMoney = (n: number) => compact.format(n);

export const shortDate = (iso: string) => format(parseISO(iso), 'd MMM', { locale: es });
export const longDate = (iso: string) => format(parseISO(iso), "EEEE d 'de' MMMM", { locale: es });
export const todayISO = () => format(new Date(), 'yyyy-MM-dd');

export interface DayTarget {
  day: SimDay;
  opening: number; // saldo con el que se empieza ese día
  gain: number; // lo que ese día debe sumar
  tier: number; // tramo sobre el que se calculó
}

/** La fila i muestra el tramo que queda vigente al cerrar; lo ganado ese día sale de la fila anterior. */
export function dayTarget(days: SimDay[], index: number, initial: number, pct: number): DayTarget {
  const prev = days[index - 1];
  return {
    day: days[index],
    opening: prev ? prev.balance : initial,
    gain: prev ? prev.dailyGain : +(initial * (pct / 100)).toFixed(2),
    tier: prev ? prev.tierBase : initial,
  };
}

export interface TierStep {
  tier: number;
  gain: number;
  fromDay: number;
  toDay: number;
  fromDate: string;
}

export function tierSteps(days: SimDay[], initial: number, pct: number): TierStep[] {
  const steps: TierStep[] = [];
  days.forEach((d, i) => {
    const t = dayTarget(days, i, initial, pct);
    const last = steps[steps.length - 1];
    if (last && last.tier === t.tier) last.toDay = d.day;
    else steps.push({ tier: t.tier, gain: t.gain, fromDay: d.day, toDay: d.day, fromDate: d.date });
  });
  return steps;
}

/** Saldo real acumulado, solo en los días con registro (los huecos no se rellenan). */
export function realBalances(days: SimDay[], records: EvolutionRecord[], initial: number) {
  const byDate = new Map(records.map((r) => [r.record_date, r.amount]));
  const balances = new Map<string, number>();
  let running = initial;
  let lastDate: string | null = null;
  for (const d of days) {
    const amount = byDate.get(d.date);
    if (amount === undefined) continue;
    running = +(running + amount).toFixed(2);
    balances.set(d.date, running);
    lastDate = d.date;
  }
  const lastDay = days.find((d) => d.date === lastDate);
  return {
    balances,
    current: running,
    lastDate,
    gap: lastDay ? +(running - lastDay.balance).toFixed(2) : null,
  };
}
