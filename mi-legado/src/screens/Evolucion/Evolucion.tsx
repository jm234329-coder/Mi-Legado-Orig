import { useEffect, useMemo, useState } from 'react';
import { parseISO } from 'date-fns';
import { useEvolutionPlanStore, type EvolutionOperation, type EvolutionPlan, type EvolutionRecord } from '../../store/useEvolutionPlanStore';
import { useAppStore } from '../../store/useAppStore';
import { simulateTiered, totalDaysBetween } from './simulateTiered';
import { PlanForm } from './PlanForm';
import { TodayHero } from './TodayHero';
import { GoalCard } from './GoalCard';
import { ProgressChart } from './ProgressChart';
import { DailyRecordForm } from './DailyRecordForm';
import { PlanSummary } from './PlanSummary';
import { TrazaTuMetaModal } from './TrazaTuMetaModal';
import { LegalNote } from './LegalNote';
import { GoalTracker } from './GoalTracker';
import { goalParams, projectGoal } from './goalMath';
import { goalSeries, planSeries } from './trackMath';
import { todayISO } from './planMath';
import './evolucion.css';
import './traza-meta.css';
import './controls.css';

interface ViewProps {
  plan: EvolutionPlan;
  records: EvolutionRecord[];
  operations: EvolutionOperation[];
}

function PlanView({ plan, records, operations }: ViewProps) {
  const [goalOpen, setGoalOpen] = useState(false);
  const goal = useEvolutionPlanStore((s) => s.goal);
  const source = useAppStore((s) => s.trackerSource);
  const today = todayISO();
  const expected = totalDaysBetween(plan.start_date, plan.end_date);
  const days = useMemo(
    () => simulateTiered(plan.initial_capital, plan.daily_pct, expected, parseISO(plan.start_date)),
    [plan.initial_capital, plan.daily_pct, plan.start_date, expected]
  );

  // Las metas de día, semana y mes salen del plan o de la meta guardada, según elija el usuario.
  const fromPlan = useMemo(() => planSeries(days, plan.initial_capital, plan.daily_pct), [days, plan.initial_capital, plan.daily_pct]);
  const fromGoal = useMemo(() => {
    if (!goal) return null;
    const result = projectGoal(goalParams(goal, plan.initial_capital));
    return result.days.length && !result.truncated ? goalSeries(result.days, plan.initial_capital) : null;
  }, [goal, plan.initial_capital]);
  const series = source === 'goal' && fromGoal ? fromGoal : fromPlan;

  const goToRegister = () => {
    document.getElementById('ce-registro')?.scrollIntoView({ block: 'start' });
    document.getElementById('ce-monto')?.focus({ preventScroll: true });
  };

  if (!days.length) {
    return <div className="ce-error">Este plan supera los límites del simulador desde el primer día.</div>;
  }

  return (
    <div className="ce-stack">
      {days.length < expected && (
        <div className="ce-error" role="alert">
          La proyección de este plan se corta en el día {days.length}: supera los límites del simulador. Cierra el plan y
          crea uno con menor porcentaje o un rango más corto.
        </div>
      )}

      <TodayHero plan={plan} days={days} records={records} onRegister={goToRegister} />
      <GoalTracker series={series} operations={operations} hasGoal={!!fromGoal} today={today} />
      <GoalCard plan={plan} records={records} onOpen={() => setGoalOpen(true)} />

      <div className="ce-columns">
        <div className="ce-stack">
          <ProgressChart days={days} records={records} initialCapital={plan.initial_capital} />
          <LegalNote />
        </div>
        <DailyRecordForm plan={plan} series={series} operations={operations} today={today} />
      </div>

      <PlanSummary plan={plan} days={days} />

      {goalOpen && <TrazaTuMetaModal plan={plan} records={records} onClose={() => setGoalOpen(false)} />}
    </div>
  );
}

export function Evolucion() {
  const plan = useEvolutionPlanStore((s) => s.plan);
  const records = useEvolutionPlanStore((s) => s.records);
  const operations = useEvolutionPlanStore((s) => s.operations);
  const initialized = useEvolutionPlanStore((s) => s.initialized);
  const loadPlan = useEvolutionPlanStore((s) => s.loadPlan);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  return (
    <div className="ce">
      {!initialized ? (
        <p className="ce-loading">Cargando tu plan...</p>
      ) : plan ? (
        <PlanView key={plan.id} plan={plan} records={records} operations={operations} />
      ) : (
        <PlanForm />
      )}
    </div>
  );
}
