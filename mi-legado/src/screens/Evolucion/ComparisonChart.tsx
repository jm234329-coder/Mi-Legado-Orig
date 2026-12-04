import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SimDay } from './simulateTiered';
import type { EvolutionRecord } from '../../store/useEvolutionPlanStore';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  days: SimDay[];
  records: EvolutionRecord[];
  initialCapital: number;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1D2320', border: '1px solid rgba(201,218,58,0.3)', borderRadius: 8, padding: '8px 12px', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
      <div style={{ color: '#8A9088', marginBottom: 4 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ color: p.color }}>
          {p.dataKey === 'plan' ? 'Plan' : 'Real'}: ${p.value?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </div>
      ))}
    </div>
  );
}

export function ComparisonChart({ days, records, initialCapital }: Props) {
  const recordsByDate = new Map(records.map((r) => [r.record_date, r]));
  let runningReal = initialCapital;
  let lastReal: { date: string; value: number } | null = null;

  const data = days.map((d) => {
    const rec = recordsByDate.get(d.date);
    let real: number | null = null;
    if (rec) {
      runningReal = +(runningReal + rec.amount).toFixed(2);
      real = runningReal;
      lastReal = { date: d.date, value: real };
    }
    return { date: d.date.slice(5), plan: d.balance, real };
  });

  const lastRealDay = lastReal ? days.find((d) => d.date === (lastReal as { date: string }).date) : null;
  const gap = lastReal && lastRealDay ? +((lastReal as { value: number }).value - lastRealDay.balance).toFixed(2) : null;
  const tickStep = Math.max(1, Math.floor(data.length / 8));

  return (
    <div>
      {gap !== null && (
        <div className={'evo2-gap-badge ' + (gap >= 0 ? 'evo2-gap-badge--up' : 'evo2-gap-badge--down')} style={{ marginBottom: 14 }}>
          <Icon name={gap >= 0 ? 'trending-up' : 'trending-down'} size={14} />
          Vas ${Math.abs(gap).toLocaleString('en-US', { minimumFractionDigits: 2 })} {gap >= 0 ? 'por encima' : 'por debajo'} del plan
        </div>
      )}
      {gap === null && (
        <div className="evo2-hint" style={{ marginBottom: 14 }}>Registrá tu primer día real para ver la comparación.</div>
      )}

      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis
            dataKey="date"
            interval={tickStep}
            tick={{ fill: '#8A9088', fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}
            axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#8A9088', fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}
            axisLine={false}
            tickLine={false}
            width={70}
            tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: '#8A9088' }} />
          <Line type="monotone" dataKey="plan" name="Plan" stroke="#C9DA3A" strokeWidth={2} strokeDasharray="4 4" dot={false} />
          <Line type="monotone" dataKey="real" name="Real" stroke="#5EC6FF" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
