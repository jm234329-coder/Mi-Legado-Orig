import { addDays, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns';
import type { EvolutionOperation } from '../../store/useEvolutionPlanStore';
import type { SimDay } from './simulateTiered';
import type { GoalDay } from './goalMath';
import { dayTarget } from './planMath';

/*
 * Control de metas: compara tus operaciones reales con lo que pide el plan
 * (o tu meta de Traza tu Meta) en el día, la semana y el mes.
 */

export interface TargetDay {
  date: string;
  close: number; // saldo con el que deberías cerrar ese día
  gain: number; // lo que ese día debe sumar
}

export interface TargetSeries {
  kind: 'plan' | 'goal';
  capital: number;
  days: TargetDay[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const iso = (d: Date) => format(d, 'yyyy-MM-dd');
const shift = (date: string, n: number) => iso(addDays(parseISO(date), n));

export function planSeries(days: SimDay[], capital: number, pct: number): TargetSeries {
  return {
    kind: 'plan',
    capital,
    days: days.map((d, i) => ({ date: d.date, close: d.balance, gain: dayTarget(days, i, capital, pct).gain })),
  };
}

export function goalSeries(days: GoalDay[], capital: number): TargetSeries {
  return { kind: 'goal', capital, days: days.map((d) => ({ date: d.date, close: d.balance, gain: d.gain })) };
}

/** Saldo que pide la serie al cerrar una fecha (el del último día con meta hasta esa fecha). */
export function closeOn(series: TargetSeries, date: string) {
  const { days } = series;
  let lo = 0;
  let hi = days.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (days[mid].date <= date) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 ? days[lo - 1].close : series.capital;
}

export function sumOps(ops: EvolutionOperation[], from: string, to: string) {
  let total = 0;
  let count = 0;
  for (const op of ops) {
    if (op.op_date < from || op.op_date > to) continue;
    total += op.amount;
    count++;
  }
  return { total: r2(total), count };
}

export interface PeriodProgress {
  from: string;
  to: string;
  target: number; // lo que la serie pide ganar en el periodo
  made: number; // lo que ganaste en el periodo
  count: number; // operaciones del periodo
  remaining: number; // lo que falta para la meta del periodo (0 si se cumplió)
  extra: number; // lo que te pasaste
  ratio: number; // 0..1+
  met: boolean;
}

/** Meta de un periodo: la parte de la serie que cae entre from y to. */
export function periodProgress(series: TargetSeries, ops: EvolutionOperation[], from: string, to: string): PeriodProgress | null {
  const first = series.days[0]?.date;
  const last = series.days[series.days.length - 1]?.date;
  if (!first || to < first || from > last) return null;

  const target = r2(closeOn(series, to) - closeOn(series, shift(from, -1)));
  const { total: made, count } = sumOps(ops, from, to);
  const met = target > 0 ? made + 0.005 >= target : true;
  return {
    from,
    to,
    target,
    made,
    count,
    remaining: met ? 0 : r2(Math.max(0, target - made)),
    extra: met ? r2(Math.max(0, made - target)) : 0,
    ratio: target > 0 ? Math.max(0, made / target) : 1,
    met,
  };
}

export interface TrackerSummary {
  status: 'before' | 'active' | 'after';
  today: string;
  day: PeriodProgress | null;
  week: PeriodProgress | null;
  month: PeriodProgress | null;
  realNow: number; // capital + todas tus operaciones hasta hoy
  closeToday: number; // con cuánto deberías cerrar hoy
  gap: number; // realNow − closeToday: negativo = vas atrasado
  tomorrow: { date: string; normal: number; need: number } | null;
}

export function trackerSummary(series: TargetSeries, ops: EvolutionOperation[], today: string): TrackerSummary {
  const first = series.days[0]?.date ?? today;
  const last = series.days[series.days.length - 1]?.date ?? today;
  const status = today < first ? 'before' : today > last ? 'after' : 'active';
  const realNow = r2(series.capital + sumOps(ops, '0000-01-01', today).total);
  const closeToday = closeOn(series, today);
  const t = parseISO(today);
  const weekFrom = iso(startOfWeek(t, { weekStartsOn: 1 }));
  const weekTo = iso(endOfWeek(t, { weekStartsOn: 1 }));

  const tomorrowISO = shift(today, 1);
  const tomorrowDay = series.days.find((d) => d.date === tomorrowISO);
  const tomorrow =
    tomorrowISO >= first && tomorrowISO <= last
      ? { date: tomorrowISO, normal: tomorrowDay?.gain ?? 0, need: r2(Math.max(0, closeOn(series, tomorrowISO) - realNow)) }
      : null;

  const active = status === 'active';
  return {
    status,
    today,
    day: active ? periodProgress(series, ops, today, today) : null,
    week: active ? periodProgress(series, ops, weekFrom, weekTo) : null,
    month: active ? periodProgress(series, ops, iso(startOfMonth(t)), iso(endOfMonth(t))) : null,
    realNow,
    closeToday,
    gap: r2(realNow - closeToday),
    tomorrow,
  };
}
