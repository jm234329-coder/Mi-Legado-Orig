import { content } from '../../data/content';
import { Icon } from '../../components/Icon/Icon';

export function Responsabilidad() {
  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase"><Icon name="eye" size={13} /> Sin filtros. Sin excusas.</div>
        <div className="hero__title">Tu <span>Responsabilidad</span></div>
        <div className="hero__desc">Este módulo refleja tu realidad. No lo que quieres ver — lo que realmente has hecho.</div>
      </div>
      <div className="grid-4 mb-lg">
        <div className="card"><div className="card__label">Hábitos cumplidos</div><div className="card__value card__value--gold">18</div><div className="card__sub">este mes</div><div className="card__icon"><Icon name="check-circle" size={16} /></div></div>
        <div className="card"><div className="card__label">Hábitos fallados</div><div className="card__value card__value--red">7</div><div className="card__sub">este mes</div><div className="card__icon"><Icon name="x-circle" size={16} /></div></div>
        <div className="card card--teal"><div className="card__label">Consistencia</div><div className="card__value card__value--teal">72%</div><div className="card__sub">últimos 30 días</div><div className="card__icon"><Icon name="bar-chart" size={16} /></div></div>
        <div className="card card--accent"><div className="card__label">Tiempo invertido</div><div className="card__value card__value--accent">43h</div><div className="card__sub">este mes</div><div className="card__icon"><Icon name="activity" size={16} /></div></div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="section-title mb-md">Hábitos — Semana actual</div>
          {content.habits.map((h) => {
            const allDone = h.days.every((d) => d === 1);
            return (
              <div key={h.name} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                {allDone ? <span style={{ color: 'var(--teal)' }}><Icon name="check" size={13} /></span> : <span style={{ color: 'var(--red)' }}><Icon name="x" size={13} /></span>}
                <span style={{ flex: 1, fontSize: '0.8125rem' }}>{h.name}</span>
                <div style={{ display: 'flex', gap: 3 }}>
                  {h.days.map((v, i) => (
                    <div key={i} style={{ width: 10, height: 10, borderRadius: 2, flexShrink: 0, background: v ? 'var(--gold)' : 'rgba(255,255,255,.07)' }} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="card">
          <div className="section-title mb-md">Diagnóstico Real</div>
          {content.diagnoses.map((d, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.75rem' }}>
              <span><Icon name={d.icon} size={14} /></span>
              <span style={{ color: d.color }}>{d.text}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
