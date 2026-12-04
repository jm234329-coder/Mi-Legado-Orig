import type { EvolutionPlan, EvolutionRecord } from '../../store/useEvolutionPlanStore';
import type { SimDay } from './simulateTiered';
import { dayTarget, longDate, money, realBalances, shortDate, signedMoney, todayISO } from './planMath';
import { useCountUp } from './useCountUp';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  plan: EvolutionPlan;
  days: SimDay[];
  records: EvolutionRecord[];
  onRegister: () => void;
}

function Ring({ value, total }: { value: number; total: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <svg className="ce-ring" viewBox="0 0 72 72" aria-hidden="true">
      <circle cx="36" cy="36" r={r} className="ce-ring__track" />
      <circle cx="36" cy="36" r={r} className="ce-ring__fill" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      <text x="36" y="40" textAnchor="middle" className="ce-ring__text">{Math.round(pct * 100)}%</text>
    </svg>
  );
}

/** Cabecera del módulo: lo que importa hoy, de un vistazo. */
export function TodayHero({ plan, days, records, onRegister }: Props) {
  const today = todayISO();
  const index = days.findIndex((d) => d.date === today);
  const status = index >= 0 ? 'active' : today < plan.start_date ? 'before' : 'after';
  const shown = status === 'after' ? days.length - 1 : Math.max(index, 0);
  const target = dayTarget(days, shown, plan.initial_capital, plan.daily_pct);
  const last = days[days.length - 1];
  const real = realBalances(days, records, plan.initial_capital);
  const elapsed = status === 'before' ? 0 : status === 'after' ? days.length : index + 1;
  const progress = (elapsed / days.length) * 100;

  const targetValue = useCountUp(status === 'after' ? last.balance : target.day.balance);
  const realValue = useCountUp(real.current);
  const finalValue = useCountUp(last.balance);

  const statusLabel = status === 'active' ? 'Plan activo' : status === 'before' ? 'Empieza pronto' : 'Plan terminado';
  const context =
    status === 'active'
      ? `${longDate(today)} · día ${elapsed} de ${days.length}`
      : status === 'before'
        ? `Empieza el ${longDate(plan.start_date)} · ${days.length} días`
        : `Terminó el ${longDate(last.date)}`;

  return (
    <section className="ce-cmd" aria-label="Resumen de hoy">
      <div className="ce-cmd__fx" aria-hidden="true" />

      <header className="ce-cmd__top">
        <div>
          <span className={`ce-live ce-live--${status}`}><i aria-hidden="true" />{statusLabel}</span>
          <h2 className="ce-cmd__title">{plan.name || 'Tu plan de evolución'}</h2>
          <p className="ce-cmd__context">{context}</p>
        </div>
        {status !== 'before' && (
          <button type="button" className="ce-btn ce-btn--primary ce-cmd__cta" onClick={onRegister}>
            <Icon name="plus" size={15} /> Registrar operación
          </button>
        )}
      </header>

      <div className="ce-kpis">
        <div className="ce-kpi ce-kpi--hero">
          <span className="ce-kpi__label">
            {status === 'active' ? 'Hoy deberías cerrar con' : status === 'before' ? 'Tu primer día deberías cerrar con' : 'Tu plan terminaba en'}
          </span>
          <strong className="ce-kpi__value ce-kpi__value--accent">{money(targetValue)}</strong>
          {status !== 'after' && (
            <span className="ce-kpi__note">Empiezas con {money(target.opening)} · meta del día <b>{signedMoney(target.gain)}</b></span>
          )}
        </div>

        <div className="ce-kpi">
          <span className="ce-kpi__label">Tu saldo real</span>
          {real.lastDate ? (
            <>
              <strong className="ce-kpi__value">{money(realValue)}</strong>
              {real.gap !== null && (
                <span className={`ce-chip ${real.gap >= 0 ? 'ce-chip--up' : 'ce-chip--down'}`}>
                  <Icon name={real.gap >= 0 ? 'trending-up' : 'trending-down'} size={13} />
                  {real.gap === 0 ? 'Igual que el plan' : `${money(Math.abs(real.gap))} ${real.gap > 0 ? 'arriba' : 'abajo'} del plan`}
                </span>
              )}
            </>
          ) : (
            <>
              <strong className="ce-kpi__value ce-kpi__value--muted">Sin registros</strong>
              <span className="ce-kpi__note">Anota tu primera operación</span>
            </>
          )}
        </div>

        <div className="ce-kpi ce-kpi--ring">
          <Ring value={elapsed} total={days.length} />
          <div>
            <span className="ce-kpi__label">Avance del plan</span>
            <strong className="ce-kpi__value ce-kpi__value--sm">{elapsed} de {days.length} días</strong>
            <span className="ce-kpi__note">{days.length - elapsed} restantes</span>
          </div>
        </div>

        <div className="ce-kpi">
          <span className="ce-kpi__label">Final proyectado</span>
          <strong className="ce-kpi__value">{money(finalValue)}</strong>
          <span className="ce-kpi__note">el {longDate(last.date)}</span>
        </div>
      </div>

      <div className="ce-route">
        <div className="ce-route__track" role="progressbar" aria-label="Días recorridos del plan" aria-valuemin={0} aria-valuemax={days.length} aria-valuenow={elapsed}>
          <div className="ce-route__fill" style={{ width: `${progress}%` }} />
          <div className="ce-route__marker" style={{ left: `${progress}%` }} />
        </div>
        <div className="ce-route__ends">
          <span>{shortDate(plan.start_date)} · {money(plan.initial_capital)}</span>
          <span>{shortDate(last.date)} · {money(last.balance)}</span>
        </div>
      </div>
    </section>
  );
}
