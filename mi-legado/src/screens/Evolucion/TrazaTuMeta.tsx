import { useMemo } from 'react';
import { parseISO } from 'date-fns';
import { useEvolutionPlanStore, type EvolutionPlan, type EvolutionRecord } from '../../store/useEvolutionPlanStore';
import { simulateTiered, totalDaysBetween } from './simulateTiered';
import { SimulationChart } from './SimulationChart';
import { SimulationTable } from './SimulationTable';
import { ExportButtons } from './ExportButtons';
import { DateLookupCard } from './DateLookupCard';
import { DailyRecordForm } from './DailyRecordForm';
import { ComparisonChart } from './ComparisonChart';
import { LegalNote } from './LegalNote';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  plan: EvolutionPlan;
  records: EvolutionRecord[];
}

export function TrazaTuMeta({ plan, records }: Props) {
  const resetPlan = useEvolutionPlanStore((s) => s.resetPlan);
  const startDate = parseISO(plan.start_date);
  const endDate = parseISO(plan.end_date);

  const days = useMemo(() => {
    const totalDays = totalDaysBetween(plan.start_date, plan.end_date);
    return simulateTiered(plan.initial_capital, plan.daily_pct, totalDays, startDate);
  }, [plan.initial_capital, plan.daily_pct, plan.start_date, plan.end_date]); // eslint-disable-line react-hooks/exhaustive-deps

  const last = days[days.length - 1];
  const targetPct = plan.target_capital && last ? Math.min(100, Math.round((last.balance / plan.target_capital) * 100)) : null;

  return (
    <div className="evo2-shell">
      <div className="evo2-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="evo2-header__eyebrow">Traza tu meta</div>
            <h1 className="evo2-header__title">{plan.name || 'Tu plan de evolución'}</h1>
            <p className="evo2-header__desc">
              ${plan.initial_capital.toLocaleString('en-US', { minimumFractionDigits: 2 })} inicial · {plan.daily_pct}% diario ·{' '}
              {plan.start_date} a {plan.end_date}
            </p>
          </div>
          <button
            className="evo2-btn evo2-btn--ghost evo2-btn--sm"
            onClick={() => { if (confirm('¿Cerrar este plan? Vas a poder crear uno nuevo, pero este dejará de estar activo.')) resetPlan(); }}
          >
            <Icon name="undo" size={13} /> Cerrar plan
          </button>
        </div>
      </div>

      <div className="evo2-stats evo2-mb">
        <div>
          <div className="evo2-stat__label">Saldo final proyectado</div>
          <div className="evo2-stat__val evo2-stat__val--accent">${last?.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        <div>
          <div className="evo2-stat__label">Total de días</div>
          <div className="evo2-stat__val">{days.length}</div>
        </div>
        <div>
          <div className="evo2-stat__label">Tramo actual</div>
          <div className="evo2-stat__val">${last?.tierBase.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        {plan.target_capital ? (
          <div>
            <div className="evo2-stat__label">Progreso a la meta</div>
            <div className="evo2-stat__val">{targetPct}%</div>
          </div>
        ) : (
          <div>
            <div className="evo2-stat__label">Ganancia diaria vigente</div>
            <div className="evo2-stat__val">${last?.dailyGain.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
        )}
      </div>

      <div className="evo2-grid">
        <div>
          <div className="evo2-card evo2-mb">
            <div className="evo2-card__head">
              <div>
                <div className="evo2-card__title">Simulación del plan</div>
                <div className="evo2-card__sub">Proyección completa día a día</div>
              </div>
              <ExportButtons plan={plan} days={days} />
            </div>
            <SimulationChart days={days} />
          </div>

          <div className="evo2-card evo2-mb">
            <div className="evo2-card__head">
              <div className="evo2-card__title">Tabla día a día</div>
            </div>
            <SimulationTable days={days} />
          </div>

          <div className="evo2-card">
            <div className="evo2-card__head">
              <div>
                <div className="evo2-card__title">Real vs. plan</div>
                <div className="evo2-card__sub">Tu avance registrado contra la proyección</div>
              </div>
            </div>
            <ComparisonChart days={days} records={records} initialCapital={plan.initial_capital} />
          </div>
        </div>

        <div>
          <div className="evo2-mb">
            <DateLookupCard days={days} startDate={startDate} endDate={endDate} />
          </div>
          <div className="evo2-mb">
            <DailyRecordForm startDate={startDate} endDate={endDate} records={records} />
          </div>
          <LegalNote />
        </div>
      </div>
    </div>
  );
}
