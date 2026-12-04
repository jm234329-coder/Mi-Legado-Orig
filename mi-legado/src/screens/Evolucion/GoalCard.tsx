import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useEvolutionPlanStore, type EvolutionPlan, type EvolutionRecord } from '../../store/useEvolutionPlanStore';
import { goalParams, goalRateLabel, monthlyRows, projectGoal, realSeries } from './goalMath';
import { longDate, money } from './planMath';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  plan: EvolutionPlan;
  records: EvolutionRecord[];
  onOpen: () => void;
}

/** Acceso directo a Traza tu Meta, con el resumen de la meta guardada. */
export function GoalCard({ plan, records, onOpen }: Props) {
  const goal = useEvolutionPlanStore((s) => s.goal);

  const info = useMemo(() => {
    if (!goal) return null;
    const result = projectGoal(goalParams(goal, plan.initial_capital));
    if (!result.days.length) return null;
    const real = realSeries(records, plan.initial_capital).current;
    const rows = monthlyRows(result.days, plan.initial_capital, (k) => format(parseISO(`${k}-01`), 'MMMM', { locale: es }));
    const done = rows.filter((r) => real >= r.close).length;
    const next = rows.find((r) => real < r.close) ?? null;
    const progress = next ? Math.max(0, Math.min(100, ((real - next.open) / (next.close - next.open)) * 100)) : 100;
    return { result, real, rows, done, next, progress };
  }, [goal, plan.initial_capital, records]);

  return (
    <section className="ce-goal">
      <div className="ce-goal__icon" aria-hidden="true"><Icon name="target" size={26} /></div>
      <div className="ce-goal__body">
        <h3 className="ce-goal__title">Traza tu meta</h3>
        {!goal || !info ? (
          <p className="ce-goal__text">
            Proyecto de crecimiento: elige tu porcentaje diario y tus fechas, mira cuánto tendrías cada día y marca tus
            metas de cada mes.
          </p>
        ) : (
          <>
            <p className="ce-goal__text">
              {goalRateLabel(goal, money)} hasta el {longDate(goal.end_date)}: proyección de{' '}
              <strong>{money(info.result.final)}</strong>. Metas mensuales cumplidas: {info.done} de {info.rows.length}.
            </p>
            {info.next ? (
              <div className="ce-goal__next">
                <span>
                  Meta de {info.next.label}: <strong>{money(info.next.close)}</strong>
                  {' · '}te faltan {money(info.next.close - info.real)}
                </span>
                <span className="ce-goal__bar" role="progressbar" aria-label={`Avance hacia la meta de ${info.next.label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(info.progress)}>
                  <span style={{ width: `${info.progress}%` }} />
                </span>
              </div>
            ) : (
              <p className="ce-goal__text ce-pos">Cumpliste todas las metas mensuales de este plan.</p>
            )}
          </>
        )}
      </div>
      <button type="button" className="ce-btn ce-btn--primary ce-goal__cta" onClick={onOpen}>
        {goal ? 'Abrir Traza tu Meta' : 'Trazar mi meta'} <Icon name="arrow-right" size={15} />
      </button>
    </section>
  );
}
