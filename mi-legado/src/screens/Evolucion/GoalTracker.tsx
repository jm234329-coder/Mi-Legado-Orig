import type { EvolutionOperation } from '../../store/useEvolutionPlanStore';
import { useAppStore } from '../../store/useAppStore';
import { Icon, type IconName } from '../../components/Icon/Icon';
import { longDate, money, shortDate } from './planMath';
import type { PeriodProgress, TargetSeries } from './trackMath';
import { trackerSummary } from './trackMath';

interface Props {
  series: TargetSeries;
  operations: EvolutionOperation[];
  hasGoal: boolean;
  today: string;
}

function Level({ title, range, p }: { title: string; range: string; p: PeriodProgress }) {
  const width = Math.min(100, p.ratio * 100);
  return (
    <div className={`ce-lvl${p.met ? ' is-met' : ''}`}>
      <div className="ce-lvl__head">
        <span className="ce-lvl__title">{title}</span>
        {p.met ? (
          <span className="ce-lvl__badge"><Icon name="check" size={12} /> Cumplida</span>
        ) : (
          <span className="ce-lvl__pct">{Math.round(width)}%</span>
        )}
      </div>
      <span className="ce-lvl__range">{range}</span>
      <div className="ce-lvl__nums">
        <strong className={p.made < 0 ? 'ce-neg' : undefined}>{money(p.made)}</strong>
        <span>de {money(p.target)}</span>
      </div>
      <div
        className="ce-lvl__bar"
        role="progressbar"
        aria-label={`Avance de ${title.toLowerCase()}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
      >
        <span style={{ width: `${width}%` }} />
      </div>
      <span className="ce-lvl__foot">
        {p.met
          ? p.extra > 0 ? `Te pasaste ${money(p.extra)}` : 'Justo en la meta'
          : `Te faltan ${money(p.remaining)}`}
        {' · '}
        {p.count} {p.count === 1 ? 'operación' : 'operaciones'}
      </span>
    </div>
  );
}

/** Cuánto llevas y cuánto te falta hoy, esta semana y este mes. */
export function GoalTracker({ series, operations, hasGoal, today }: Props) {
  const source = useAppStore((s) => s.trackerSource);
  const setSource = useAppStore((s) => s.setTrackerSource);
  const t = trackerSummary(series, operations, today);
  const label = series.kind === 'goal' ? 'tu meta' : 'tu plan';

  const lines: { icon: IconName; tone: 'up' | 'down' | 'gold'; text: React.ReactNode }[] = [];
  if (t.status === 'before') {
    lines.push({ icon: 'calendar', tone: 'gold', text: <>Tu primera meta diaria es el {longDate(series.days[0].date)}.</> });
  } else if (t.status === 'after') {
    lines.push({
      icon: t.gap >= 0 ? 'check-circle' : 'info',
      tone: t.gap >= 0 ? 'up' : 'down',
      text: t.gap >= 0
        ? <>Terminaste con <strong>{money(t.realNow)}</strong>: {money(t.gap)} por encima de {label}.</>
        : <>Terminaste con <strong>{money(t.realNow)}</strong>: te faltaron {money(-t.gap)} para {label}.</>,
    });
  } else if (t.day) {
    const d = t.day;
    if (d.target <= 0) {
      lines.push({ icon: 'calendar', tone: 'gold', text: <>Hoy no hay meta en {label}: el primer día de profit es mañana.</> });
    } else if (d.met) {
      lines.push({
        icon: 'check-circle',
        tone: 'up',
        text: <>¡Cumpliste la meta de hoy!{d.extra > 0 && <> Hiciste <strong>{money(d.extra)}</strong> de más de profit.</>}</>,
      });
    } else {
      lines.push({
        icon: 'target',
        tone: 'gold',
        text: <>Te faltan <strong>{money(d.remaining)}</strong> para la meta de hoy ({money(d.made)} de {money(d.target)}).</>,
      });
    }
  }

  if (t.status === 'active') {
    lines.push(
      t.gap < 0
        ? { icon: 'trending-down', tone: 'down', text: <>Para estar al día con {label} te faltan <strong>{money(-t.gap)}</strong>: hoy deberías cerrar con {money(t.closeToday)} y llevas {money(t.realNow)}.</> }
        : { icon: 'trending-up', tone: 'up', text: t.gap === 0 ? <>Vas justo al día con {label}.</> : <>Vas <strong>{money(t.gap)}</strong> adelantado de {label}.</> }
    );
    if (t.tomorrow && t.tomorrow.normal > 0) {
      const { need, normal } = t.tomorrow;
      lines.push({
        icon: 'calendar',
        tone: need <= normal ? 'up' : 'gold',
        text:
          need === 0 ? <>Mañana ya lo tienes cubierto: no necesitas operar para seguir al día.</>
          : need < normal ? <>Mañana solo necesitarás <strong>{money(need)}</strong> (la meta normal es {money(normal)}).</>
          : need > normal ? <>Mañana necesitarás <strong>{money(need)}</strong> para ponerte al día (la meta normal es {money(normal)}).</>
          : <>Mañana tu meta es <strong>{money(normal)}</strong>.</>,
      });
    }
  }

  return (
    <section className="ce-panel ce-track" aria-label="Control de metas">
      <div className="ce-panel__head">
        <div>
          <h3 className="section-title">Tu control de metas</h3>
          <p className="ce-panel__sub">Se suma cada operación que registras. Hoy, esta semana y este mes, contra {label}.</p>
        </div>
        {hasGoal && (
          <div className="ce-segment" role="group" aria-label="Medir contra">
            <button type="button" aria-pressed={source === 'plan'} onClick={() => setSource('plan')}>Mi plan</button>
            <button type="button" aria-pressed={source === 'goal'} onClick={() => setSource('goal')}>Traza tu Meta</button>
          </div>
        )}
      </div>

      <ul className="ce-track__msgs" aria-live="polite">
        {lines.map((l, i) => (
          <li key={i} className={`ce-msg ce-msg--${l.tone}`}>
            <Icon name={l.icon} size={16} />
            <span>{l.text}</span>
          </li>
        ))}
      </ul>

      {t.status === 'active' && (t.day || t.week || t.month) && (
        <div className="ce-lvls">
          {t.day && <Level title="Hoy" range={longDate(today)} p={t.day} />}
          {t.week && <Level title="Esta semana" range={`${shortDate(t.week.from)} al ${shortDate(t.week.to)}`} p={t.week} />}
          {t.month && <Level title="Este mes" range={`${shortDate(t.month.from)} al ${shortDate(t.month.to)}`} p={t.month} />}
        </div>
      )}
    </section>
  );
}
