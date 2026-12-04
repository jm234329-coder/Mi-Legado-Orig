import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area, AreaChart, Brush, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { PulseDot } from './ProgressChart';
import { blocksEarned, firstDayReaching, type GoalDay, type MonthRow } from './goalMath';
import { compactMoney, longDate, money, shortDate } from './planMath';
import { Icon } from '../../components/Icon/Icon';

/* ── Gráfica ───────────────────────────────────────────────── */

interface ChartPoint {
  date: string;
  day: number;
  plan: number;
  base: number;
  gain: number;
  milestone: number | null;
  real: number | null;
}

interface ChartProps {
  days: GoalDay[];
  capital: number;
  realByDate: Map<string, number>;
  today: string;
  selected: string | null;
  onSelect: (date: string) => void;
  fixed?: boolean;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function GoalChart({ days, capital, realByDate, today, selected, onSelect, fixed = false }: ChartProps) {
  const [scale, setScale] = useState<'linear' | 'log'>('linear');
  const [hover, setHover] = useState<ChartPoint | null>(null);

  const data = useMemo(() => {
    // Con miles de días se muestrea, pero se conservan cierres de mes, hoy, la fecha elegida y los registros.
    const step = Math.max(1, Math.ceil(days.length / 360));
    const out: ChartPoint[] = [];
    days.forEach((d, i) => {
      const monthEnd = i === days.length - 1 || days[i + 1].date.slice(0, 7) !== d.date.slice(0, 7);
      const real = realByDate.get(d.date) ?? null;
      if (i % step && !monthEnd && real === null && d.date !== today && d.date !== selected) return;
      out.push({ date: d.date, day: d.day, plan: d.balance, base: d.base, gain: d.gain, milestone: monthEnd ? d.balance : null, real });
    });
    return out;
  }, [days, realByDate, today, selected]);

  const byDate = useMemo(() => new Map(data.map((p) => [p.date, p])), [data]);
  const last = data[data.length - 1];
  const sel = selected ? byDate.get(selected) : undefined;
  const focus = hover ?? sel ?? last;
  const growth = ((focus.plan - capital) / capital) * 100;

  return (
    <div className="tm-card tm-chart">
      <div className="tm-card__head">
        <div className="tm-ticker" aria-live="polite">
          <span className="tm-label">Curva de crecimiento · {longDate(focus.date)} · día {focus.day}</span>
          <strong className="tm-ticker__value">{money(focus.plan)}</strong>
          <span className="tm-ticker__meta">
            <span className="tm-up">▲ {growth.toLocaleString('en-US', { maximumFractionDigits: 1 })}%</span>
            <span>{fixed ? '' : `Base ${money(focus.base)} · `}+{money(focus.gain)} ese día</span>
            {focus.real !== null && <span className="tm-ticker__real">Real {money(focus.real)}</span>}
          </span>
        </div>
        <div className="tm-seg" role="group" aria-label="Escala de la gráfica">
          <button type="button" aria-pressed={scale === 'linear'} onClick={() => setScale('linear')}>Lineal</button>
          <button type="button" aria-pressed={scale === 'log'} onClick={() => setScale('log')}>Logarítmica</button>
        </div>
      </div>
      <div className="tm-legend">
        <span><i className="tm-legend__plan" /> Proyección</span>
        <span><i className="tm-legend__dot" /> Cierre de mes</span>
        {realByDate.size > 0 && <span><i className="tm-legend__real" /> Tu saldo real</span>}
        <span className="tm-legend__hint">Toca la curva para consultar ese día</span>
      </div>
      <div className="tm-chartwrap">
        <ResponsiveContainer width="100%" height={340}>
          <ComposedChart
            data={data}
            margin={{ top: 16, right: 4, left: 8, bottom: 0 }}
            onMouseMove={(s: { activeLabel?: string | number } | null) => setHover(s?.activeLabel ? byDate.get(String(s.activeLabel)) ?? null : null)}
            onMouseLeave={() => setHover(null)}
            onClick={(s: { activeLabel?: string | number } | null) => { if (s?.activeLabel) onSelect(String(s.activeLabel)); }}
            style={{ cursor: 'crosshair' }}
          >
            <defs>
              <linearGradient id="tmFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--tm-accent)" stopOpacity={0.45} />
                <stop offset="55%" stopColor="var(--tm-accent)" stopOpacity={0.12} />
                <stop offset="100%" stopColor="var(--tm-accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--tm-line)" strokeDasharray="2 6" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={40} tick={{ fill: 'var(--tm-muted)', fontSize: 11 }} axisLine={false} tickLine={false} dy={6} />
            <YAxis
              orientation="right"
              scale={scale}
              domain={scale === 'log' ? ['dataMin', 'dataMax'] : [0, 'auto']}
              allowDataOverflow
              tickFormatter={compactMoney}
              width={60}
              tick={{ fill: 'var(--tm-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={() => null} cursor={{ stroke: 'var(--tm-accent)', strokeOpacity: 0.55, strokeDasharray: '3 4' }} />
            {byDate.has(today) && (
              <ReferenceLine x={today} stroke="var(--tm-text)" strokeOpacity={0.3} strokeDasharray="4 4" label={{ value: 'HOY', position: 'top', fill: 'var(--tm-muted)', fontSize: 10, fontWeight: 700 }} />
            )}
            {sel && <ReferenceLine x={sel.date} stroke="var(--tm-accent)" strokeOpacity={0.5} />}
            {/* Halo: la misma curva, ancha y tenue, da el brillo. */}
            <Line type="monotone" dataKey="plan" stroke="var(--tm-accent)" strokeOpacity={0.2} strokeWidth={10} dot={false} activeDot={false} isAnimationActive={false} legendType="none" />
            <Area
              type="monotone"
              dataKey="plan"
              stroke="var(--tm-accent)"
              strokeWidth={2.5}
              fill="url(#tmFill)"
              baseValue="dataMin"
              isAnimationActive={!reduced()}
              animationDuration={1100}
              activeDot={{ r: 6, fill: 'var(--tm-accent)', stroke: 'var(--tm-card)', strokeWidth: 3 }}
            />
            <Line dataKey="milestone" stroke="none" dot={{ r: 4, fill: 'var(--tm-card)', stroke: 'var(--tm-accent)', strokeWidth: 2 }} activeDot={false} isAnimationActive={false} legendType="none" />
            <Line type="linear" dataKey="real" stroke="var(--tm-text)" strokeWidth={2} dot={{ r: 3.5, fill: 'var(--tm-text)' }} connectNulls={false} isAnimationActive={false} />
            <ReferenceDot x={last.date} y={last.plan} shape={(p: { cx?: number; cy?: number }) => <PulseDot cx={p.cx} cy={p.cy} color="var(--tm-accent)" />} />
            {sel && sel.date !== last.date && <ReferenceDot x={sel.date} y={sel.plan} r={7} fill="var(--tm-accent)" stroke="var(--tm-card)" strokeWidth={3} />}
            {data.length > 60 && (
              <Brush dataKey="date" height={34} travellerWidth={10} stroke="var(--tm-accent)" fill="var(--tm-card-2)" tickFormatter={shortDate}>
                <AreaChart data={data}>
                  <Area dataKey="plan" stroke="var(--tm-accent)" fill="var(--tm-accent-soft)" isAnimationActive={false} />
                </AreaChart>
              </Brush>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {data.length > 60 && <p className="tm-muted tm-chart__hint">Arrastra los extremos de la barra de abajo para hacer zoom en un periodo.</p>}
    </div>
  );
}

/* ── Niveles ───────────────────────────────────────────────── */

interface LevelsProps {
  days: GoalDay[];
  capital: number;
  block: number;
  levels: number;
  realBalance: number;
}

export function GoalLevels({ days, capital, block, levels, realBalance }: LevelsProps) {
  const reached = blocksEarned(realBalance, capital, block);
  const last = Math.max(levels, reached);
  const from = Math.max(0, reached - 3);
  const to = Math.min(last, reached + 40);
  const next = capital + (reached + 1) * block;
  const rowRef = useRef<HTMLOListElement>(null);
  const currentRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (rowRef.current && currentRef.current) rowRef.current.scrollLeft = Math.max(0, currentRef.current.offsetLeft - 96);
  }, [reached, from]);

  const nodes = [];
  for (let k = from; k <= to; k++) nodes.push(k);

  return (
    <div className="tm-card">
      <p className="tm-levels__summary">
        {reached >= levels ? (
          <>Tu saldo real ya alcanzó los <strong>{levels.toLocaleString('en-US')}</strong> niveles de esta proyección. Vas en el nivel <strong>{reached}</strong>.</>
        ) : (
          <>
            Llevas <strong>{reached}</strong> de <strong>{levels.toLocaleString('en-US')}</strong> niveles proyectados. Siguiente
            nivel: <strong>{money(next)}</strong>, te faltan {money(next - realBalance)}.
          </>
        )}
      </p>
      <ol className="tm-levels" ref={rowRef} tabIndex={0} aria-label="Niveles de capital">
        {from > 0 && <li className="tm-level tm-level--cap">{from} superados</li>}
        {nodes.map((k) => {
          const amount = capital + k * block;
          const state = k < reached ? 'done' : k === reached ? 'current' : 'locked';
          const when = k === 0 ? null : firstDayReaching(days, amount);
          const label = state === 'done' ? 'Alcanzado' : state === 'current' ? 'Tu nivel actual' : when ? `Proyectado el ${longDate(when.date)}` : 'Fuera del plan';
          return (
            <li key={k} ref={state === 'current' ? currentRef : undefined} className={`tm-level tm-level--${state}`} title={label}>
              <span className="tm-level__dot" aria-hidden="true">
                <Icon name={state === 'done' ? 'check' : state === 'current' ? 'star' : 'lock'} size={state === 'current' ? 22 : 14} />
              </span>
              <span className="tm-level__amount">{money(amount).replace('.00', '')}</span>
              <span className="tm-level__when">{state === 'locked' && when ? shortDate(when.date) : state === 'current' ? 'Ahora' : ''}</span>
              <span className="sr-only">{label}</span>
            </li>
          );
        })}
        {to < last && <li className="tm-level tm-level--cap">+{(last - to).toLocaleString('en-US')} niveles más</li>}
      </ol>
    </div>
  );
}

/* ── Checklist mensual ─────────────────────────────────────── */

interface MonthsProps {
  rows: MonthRow[];
  realBalance: number;
  today: string;
}

export function GoalMonths({ rows, realBalance, today }: MonthsProps) {
  const nextIndex = rows.findIndex((r) => realBalance < r.close);
  return (
    <div className="tm-card tm-card--flush">
      <div className="tm-table-wrap" tabIndex={0}>
        <table className="tm-table">
          <thead>
            <tr>
              <th><span className="sr-only">Estado</span></th>
              <th>Mes</th>
              <th>Capital inicio</th>
              <th>Capital cierre</th>
              <th>Ganancia</th>
              <th>Crecimiento</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const done = realBalance >= r.close;
              const isNext = i === nextIndex;
              const progress = isNext ? Math.max(0, Math.min(100, ((realBalance - r.open) / (r.close - r.open)) * 100)) : 0;
              return (
                <tr key={r.key} className={done ? 'is-done' : isNext ? 'is-next' : undefined}>
                  <td>
                    <span className={`tm-check${done ? ' tm-check--on' : ''}`} role="img" aria-label={done ? 'Meta cumplida' : 'Pendiente'}>
                      {done && <Icon name="check" size={13} />}
                    </span>
                  </td>
                  <td className="tm-table__month">
                    {r.label}
                    {today.slice(0, 7) === r.key && <span className="tm-tag">En curso</span>}
                    {isNext && (
                      <span className="tm-next">
                        <span className="tm-next__bar"><span style={{ width: `${progress}%` }} /></span>
                        Te faltan {money(r.close - realBalance)}
                      </span>
                    )}
                  </td>
                  <td>{money(r.open)}</td>
                  <td className="tm-table__strong">{money(r.close)}</td>
                  <td className="tm-up">+{money(r.gain)}</td>
                  <td>+{r.growth.toFixed(1)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Tabla día a día ───────────────────────────────────────── */

export function GoalDayTable({ days, today, kind }: { days: GoalDay[]; today: string; kind: 'blocks' | 'compound' | 'fixed' }) {
  const [open, setOpen] = useState(false);
  const blocks = kind === 'blocks';
  const fixed = kind === 'fixed';
  const ups = days.filter((d) => (blocks ? d.baseUp : d.levelUp)).length;
  return (
    <details className="tm-card tm-days" onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <span>
          <strong>Tabla día a día</strong>
          <span className="tm-muted">
            {' · '}{days.length} días · {blocks ? `la base sube ${ups} ${ups === 1 ? 'vez' : 'veces'}` : `${ups} ${ups === 1 ? 'nivel' : 'niveles'}`}
          </span>
        </span>
        <Icon name="chevron-right" size={16} className="tm-days__chev" />
      </summary>
      {open && (
        <div className="tm-table-wrap tm-table-wrap--tall" tabIndex={0}>
          <table className="tm-table">
            <thead>
              <tr><th>Día</th><th>Fecha</th>{!fixed && <th>{blocks ? 'Base' : 'Saldo inicial'}</th>}<th>Ganancia del día</th><th>Saldo</th></tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className={d.date === today ? 'is-today' : undefined}>
                  <td>{d.day}</td>
                  <td>{shortDate(d.date)} {d.date.slice(0, 4)}</td>
                  {!fixed && <td>{money(d.base)}</td>}
                  <td className="tm-up">+{money(d.gain)}</td>
                  <td className="tm-table__strong">
                    {money(d.balance)}
                    {d.baseUp && <span className="tm-tag tm-tag--accent">Base sube a {money(d.nextBase)}</span>}
                    {!blocks && d.levelUp && <span className="tm-tag tm-tag--accent">Nivel {d.level}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
