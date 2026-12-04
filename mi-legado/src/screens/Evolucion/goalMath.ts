import { addDays, differenceInCalendarDays, format, isWeekend, parseISO } from 'date-fns';

/*
 * Traza tu Meta: ganancia diaria con recálculo escalonado de la base.
 * No es interés compuesto diario.
 *  - Cada día se gana base × P y se suma al saldo.
 *  - La base solo sube cuando lo ganado (saldo − C) completa un bloque B:
 *      base = C + B × floor((saldo − C) / B)
 *    y la nueva base rige desde el día siguiente.
 *  - Se cuentan el primer y el último día (14/08/2026 a 20/03/2027 = 219 días).
 * En modo monto fijo se gana la misma cantidad todos los días: no hay base
 * que recalcular y cada bloque B ganado cuenta como un nivel.
 * Con crecimiento compuesto (solo en porcentaje) cada día se gana P sobre todo
 * el saldo del día anterior; los bloques B solo marcan niveles.
 */

export const GOAL_MAX_DAYS = 3650;
export const GOAL_MAX_BALANCE = 1e12;
// Absorbe el error de coma flotante: 20 + 1.2 × 100 no da 140 exacto.
const EPS = 1e-7;

export type GoalMode = 'pct' | 'fixed';
export type GoalGrowth = 'blocks' | 'compound';

export interface GoalParams {
  capital: number;
  mode: GoalMode;
  growth: GoalGrowth; // solo cuenta en modo porcentaje
  pct: number;
  amount: number; // ganancia diaria en modo monto fijo
  block: number;
  start: string; // yyyy-MM-dd
  end: string;
  countStartDay: boolean;
  skipWeekends: boolean;
}

export interface GoalDay {
  day: number;
  date: string;
  base: number; // base con la que se calculó la ganancia de ese día
  gain: number;
  balance: number;
  baseUp: boolean; // al cerrar este día la base sube (rige desde mañana)
  nextBase: number;
  level: number; // bloques completos ganados al cerrar el día
  levelUp: boolean; // este día se completa al menos un bloque
}

export interface GoalResult {
  days: GoalDay[];
  final: number;
  totalGain: number;
  levels: number; // bloques completos ganados
  recalcs: number; // veces que subió la base
  finalBase: number;
  finalDailyGain: number; // lo que se ganaría por día con la base final
  truncated: boolean;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function blocksEarned(balance: number, capital: number, block: number) {
  return Math.max(0, Math.floor((balance - capital) / block + EPS));
}

/** Fechas que cuentan como día de profit, según las opciones. */
export function goalDates(p: Pick<GoalParams, 'start' | 'end' | 'countStartDay' | 'skipWeekends'>) {
  const start = parseISO(p.start);
  const span = differenceInCalendarDays(parseISO(p.end), start);
  const dates: string[] = [];
  for (let i = p.countStartDay ? 0 : 1; i <= span && dates.length <= GOAL_MAX_DAYS; i++) {
    const d = addDays(start, i);
    if (p.skipWeekends && isWeekend(d)) continue;
    dates.push(format(d, 'yyyy-MM-dd'));
  }
  return dates;
}

export function projectGoal(p: GoalParams): GoalResult {
  const dates = goalDates(p);
  const days: GoalDay[] = [];
  let base = p.capital;
  let balance = p.capital;
  let recalcs = 0;
  let level = 0;
  let truncated = dates.length > GOAL_MAX_DAYS;
  const fixed = p.mode === 'fixed';
  const compound = !fixed && p.growth === 'compound';

  for (const date of dates.slice(0, GOAL_MAX_DAYS)) {
    // En compuesto la base de cada día es el saldo con el que abre.
    const gain = fixed ? p.amount : base * (p.pct / 100);
    balance += gain;
    if (!(balance <= GOAL_MAX_BALANCE)) { truncated = true; break; }

    const earned = blocksEarned(balance, p.capital, p.block);
    const nextBase = fixed ? base : compound ? balance : p.capital + p.block * earned;
    const baseUp = !compound && nextBase > base;
    if (baseUp) recalcs++;
    days.push({
      day: days.length + 1, date, base: r2(base), gain: r2(gain), balance: r2(balance),
      baseUp, nextBase: r2(nextBase), level: earned, levelUp: earned > level,
    });
    level = earned;
    base = nextBase;
  }

  const final = days.length ? days[days.length - 1].balance : p.capital;
  return {
    days,
    final,
    totalGain: r2(final - p.capital),
    levels: blocksEarned(final, p.capital, p.block),
    recalcs,
    finalBase: r2(base),
    finalDailyGain: r2(fixed ? p.amount : base * (p.pct / 100)),
    truncated,
  };
}

/** Saldo proyectado en una fecha: el del último día de profit hasta esa fecha. */
export function balanceOn(days: GoalDay[], date: string, capital: number) {
  let found: GoalDay | null = null;
  for (const d of days) {
    if (d.date > date) break;
    found = d;
  }
  return { day: found, balance: found ? found.balance : capital };
}

interface SavedGoal {
  goal_mode?: GoalMode;
  growth?: GoalGrowth;
  daily_pct: number | null;
  daily_amount?: number | null;
  block_size: number;
  start_date: string;
  end_date: string;
  count_start_day: boolean;
  skip_weekends: boolean;
}

/** El capital siempre es el del plan: la meta no lo puede cambiar. */
export function goalParams(goal: SavedGoal, capital: number): GoalParams {
  return {
    capital,
    mode: goal.goal_mode === 'fixed' ? 'fixed' : 'pct',
    growth: goal.growth === 'compound' ? 'compound' : 'blocks',
    pct: goal.daily_pct ?? 0,
    amount: goal.daily_amount ?? 0,
    block: goal.block_size,
    start: goal.start_date,
    end: goal.end_date,
    countStartDay: true, // regla del usuario: del primer al último día, aunque la meta vieja diga otra cosa
    skipWeekends: goal.skip_weekends,
  };
}

/** Saldo real: capital del plan más todos los resultados registrados. */
export function realSeries(records: { record_date: string; amount: number }[], capital: number) {
  const byDate = new Map<string, number>();
  let running = capital;
  for (const r of [...records].sort((a, b) => a.record_date.localeCompare(b.record_date))) {
    running = r2(running + r.amount);
    byDate.set(r.record_date, running);
  }
  return { current: running, byDate };
}

/** Primer día en que la proyección alcanza un monto (los saldos solo suben). */
export function firstDayReaching(days: GoalDay[], amount: number) {
  let lo = 0;
  let hi = days.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (days[mid].balance + EPS >= amount) hi = mid;
    else lo = mid + 1;
  }
  return days[lo] ?? null;
}

export interface MonthRow {
  key: string; // yyyy-MM
  label: string;
  open: number;
  close: number;
  gain: number;
  growth: number; // %
  lastDate: string;
}

export function monthlyRows(days: GoalDay[], capital: number, labelOf: (key: string) => string): MonthRow[] {
  const rows: MonthRow[] = [];
  let open = capital;
  for (const d of days) {
    const key = d.date.slice(0, 7);
    let row = rows[rows.length - 1];
    if (!row || row.key !== key) {
      row = { key, label: labelOf(key), open, close: open, gain: 0, growth: 0, lastDate: d.date };
      rows.push(row);
    }
    row.close = d.balance;
    row.lastDate = d.date;
    row.gain = r2(row.close - row.open);
    row.growth = row.open > 0 ? (row.gain / row.open) * 100 : 0;
    open = d.balance;
  }
  return rows;
}

/** "5% diario" o "$6.00 diarios", para textos cortos. */
export function goalRateLabel(goal: SavedGoal, money: (n: number) => string) {
  if (goal.goal_mode === 'fixed') return `${money(goal.daily_amount ?? 0)} diarios`;
  return `${goal.daily_pct ?? 0}% diario${goal.growth === 'compound' ? ' compuesto' : ''}`;
}
