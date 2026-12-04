import { useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SimDay } from './simulateTiered';
import type { EvolutionRecord } from '../../store/useEvolutionPlanStore';
import { compactMoney, longDate, money, realBalances, shortDate, signedMoney, todayISO } from './planMath';

interface Props {
  days: SimDay[];
  records: EvolutionRecord[];
  initialCapital: number;
}

interface Point {
  date: string;
  plan: number;
  real: number | null;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Punto final que late, como el último precio en una terminal. */
export function PulseDot({ cx, cy, color }: { cx?: number; cy?: number; color: string }) {
  if (cx === undefined || cy === undefined) return <g />;
  return (
    <g>
      <circle cx={cx} cy={cy} r={6} fill={color} className="chart-pulse" />
      <circle cx={cx} cy={cy} r={5} fill={color} stroke="var(--chart-ring, #0a0a12)" strokeWidth={2} />
    </g>
  );
}

export function ProgressChart({ days, records, initialCapital }: Props) {
  const today = todayISO();
  const todayIndex = days.findIndex((d) => d.date === today);
  const real = realBalances(days, records, initialCapital);
  const [view, setView] = useState<'today' | 'all'>('today');
  const [hover, setHover] = useState<Point | null>(null);

  const data: Point[] = days.map((d) => ({ date: d.date, plan: d.balance, real: real.balances.get(d.date) ?? null }));
  const lastRealIndex = days.findIndex((d) => d.date === real.lastDate);
  const canZoom = todayIndex >= 0;
  const shown = view === 'today' && canZoom ? data.slice(0, Math.max(todayIndex + 8, lastRealIndex + 1, 14)) : data;
  const byDate = new Map(shown.map((p) => [p.date, p]));
  const lastReal = real.lastDate ? byDate.get(real.lastDate) : undefined;

  const focus = hover ?? lastReal ?? shown[shown.length - 1];
  const focusValue = focus.real ?? focus.plan;
  const diff = focus.real !== null ? +(focus.real - focus.plan).toFixed(2) : null;

  return (
    <section className="ce-panel ce-chartcard">
      <div className="ce-panel__head">
        <div>
          <h3 className="section-title">Tu avance contra el plan</h3>
          <div className="ce-ticker" aria-live="polite">
            <strong>{money(focusValue)}</strong>
            {diff !== null ? (
              <span className={diff >= 0 ? 'ce-pos' : 'ce-neg'}>{signedMoney(diff)} vs. plan</span>
            ) : (
              <span className="ce-ticker__muted">plan</span>
            )}
            <span className="ce-ticker__muted">{longDate(focus.date)}</span>
          </div>
        </div>
        {canZoom && (
          <div className="ce-segment" role="group" aria-label="Periodo de la gráfica">
            <button type="button" aria-pressed={view === 'today'} onClick={() => setView('today')}>Hasta hoy</button>
            <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>Plan completo</button>
          </div>
        )}
      </div>

      <div className="ce-legend">
        <span><i className="ce-legend__plan" /> Plan</span>
        <span><i className="ce-legend__real" /> Real</span>
        {!real.lastDate && <span>Tu línea aparece al registrar el primer día.</span>}
      </div>

      <div className="ce-chartwrap">
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart
            data={shown}
            margin={{ top: 20, right: 4, left: 8, bottom: 0 }}
            onMouseMove={(s: { activeLabel?: string | number } | null) => setHover(s?.activeLabel ? byDate.get(String(s.activeLabel)) ?? null : null)}
            onMouseLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id="ceRealFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="cePlanFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9999bb" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#9999bb" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="2 6" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={32} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} dy={6} />
            <YAxis orientation="right" tickFormatter={compactMoney} width={56} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={() => null} cursor={{ stroke: 'var(--gold-light)', strokeOpacity: 0.45, strokeDasharray: '3 4' }} />
            {todayIndex >= 0 && (
              <ReferenceLine x={today} stroke="var(--gold)" strokeOpacity={0.4} strokeDasharray="4 4" label={{ value: 'HOY', position: 'top', fill: 'var(--gold)', fontSize: 10, fontWeight: 700 }} />
            )}
            <Area type="monotone" dataKey="plan" stroke="#9999bb" strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="5 5" fill="url(#cePlanFill)" isAnimationActive={false} activeDot={{ r: 4, fill: '#9999bb', stroke: 'none' }} />
            {/* Halo: la misma línea, ancha y tenue, da el brillo. */}
            <Line type="monotone" dataKey="real" stroke="var(--gold)" strokeOpacity={0.22} strokeWidth={9} dot={false} activeDot={false} connectNulls={false} isAnimationActive={false} legendType="none" />
            <Area
              type="monotone"
              dataKey="real"
              stroke="var(--gold-light)"
              strokeWidth={2.5}
              fill="url(#ceRealFill)"
              connectNulls={false}
              dot={{ r: 3, fill: 'var(--gold-light)', stroke: 'none' }}
              activeDot={{ r: 6, fill: 'var(--gold-light)', stroke: 'var(--bg-base)', strokeWidth: 3 }}
              isAnimationActive={!reduced()}
              animationDuration={900}
            />
            {lastReal && lastReal.real !== null && (
              <ReferenceDot x={lastReal.date} y={lastReal.real} shape={(p: { cx?: number; cy?: number }) => <PulseDot cx={p.cx} cy={p.cy} color="var(--gold-light)" />} />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
