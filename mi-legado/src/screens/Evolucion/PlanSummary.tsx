import { useEvolutionPlanStore, type EvolutionPlan } from '../../store/useEvolutionPlanStore';
import type { SimDay } from './simulateTiered';
import { ExportButtons } from './ExportButtons';
import { money, shortDate } from './planMath';
import { Icon } from '../../components/Icon/Icon';
import { useConfirm } from './useConfirm';

interface Props {
  plan: EvolutionPlan;
  days: SimDay[];
}

export function PlanSummary({ plan, days }: Props) {
  const resetPlan = useEvolutionPlanStore((s) => s.resetPlan);
  const { confirm, dialog } = useConfirm();
  const last = days[days.length - 1];
  const targetPct = plan.target_capital ? Math.min(100, Math.round((last.balance / plan.target_capital) * 100)) : null;

  const close = async () => {
    const ok = await confirm({
      title: '¿Cerrar este plan?',
      message: 'Podrás crear uno nuevo, pero este plan y su meta dejarán de estar activos.',
      confirmLabel: 'Cerrar plan',
      tone: 'danger',
    });
    if (ok) await resetPlan();
  };

  return (
    <section className="ce-panel">
      <div className="ce-panel__head">
        <div>
          <h3 className="section-title">Tu plan de trading</h3>
          <p className="ce-panel__sub">Base de todo el módulo. Tu meta usa este mismo capital inicial.</p>
        </div>
        <div className="ce-panel__actions">
          <ExportButtons plan={plan} days={days} />
          <button type="button" className="ce-btn ce-btn--ghost" onClick={close}>
            <Icon name="undo" size={13} /> Cerrar plan
          </button>
        </div>
      </div>
      <dl className="ce-facts">
        <div><dt>Capital inicial</dt><dd>{money(plan.initial_capital)}</dd></div>
        <div><dt>Porcentaje diario</dt><dd>{plan.daily_pct}%</dd></div>
        <div><dt>Periodo</dt><dd>{shortDate(plan.start_date)} a {shortDate(plan.end_date)}</dd></div>
        <div><dt>Duración</dt><dd>{days.length} días</dd></div>
        <div className="ce-facts__final"><dt>Saldo final proyectado</dt><dd>{money(last.balance)}</dd></div>
        {plan.target_capital !== null && targetPct !== null && (
          <div><dt>Capital objetivo {money(plan.target_capital)}</dt><dd>El plan cubre {targetPct}%</dd></div>
        )}
      </dl>
      {dialog}
    </section>
  );
}
