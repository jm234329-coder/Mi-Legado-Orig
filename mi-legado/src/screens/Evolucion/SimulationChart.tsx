import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SimDay } from './simulateTiered';

interface Props {
  days: SimDay[];
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1D2320', border: '1px solid rgba(201,218,58,0.3)', borderRadius: 8, padding: '8px 12px', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
      <div style={{ color: '#8A9088', marginBottom: 4 }}>{label}</div>
      <div style={{ color: '#C9DA3A', fontWeight: 600 }}>${payload[0].value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
    </div>
  );
}

export function SimulationChart({ days }: Props) {
  const data = days.map((d) => ({ date: d.date.slice(5), balance: d.balance }));
  const tickStep = Math.max(1, Math.floor(data.length / 8));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="evo2PlanFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9DA3A" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#C9DA3A" stopOpacity={0} />
          </linearGradient>
        </defs>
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
        <Area type="monotone" dataKey="balance" stroke="#C9DA3A" strokeWidth={2} fill="url(#evo2PlanFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
