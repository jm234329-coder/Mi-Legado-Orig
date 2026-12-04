import { Link } from 'react-router-dom';
import { user } from '../../data/user';
import { content } from '../../data/content';
import { useAppStore } from '../../store/useAppStore';
import { WeekBarChart } from '../../components/WeekBarChart/WeekBarChart';
import { MissionRow } from '../../components/MissionRow/MissionRow';
import { useMissionActions } from '../../hooks/useMissionActions';
import { Icon } from '../../components/Icon/Icon';

function StatCard({ label, value, valueClass, sub, pct, fillClass }: {
  label: string; value: string | number; valueClass: string; sub: string; pct: number; fillClass: string;
}) {
  return (
    <div className={`card card--${valueClass}`}>
      <div className="card__label">{label}</div>
      <div className={`card__value card__value--${valueClass}`}>{value}</div>
      <div className="card__sub">{sub}</div>
      <div className="prog-bar mt-sm"><div className={`prog-fill prog-fill--${fillClass}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function Inicio() {
  const missionsDone = useAppStore((s) => s.missionsDone);
  const { toggle } = useMissionActions();
  const preview = content.missions.slice(0, 3);

  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase">FILOSOFÍA DEL DÍA</div>
        <div className="hero__title">Cada acción construye<br />tu <span>LEGADO</span></div>
        <div className="hero__desc">Sistema de evolución activo. 3 misiones en curso — 2 módulos en progreso — 1 alerta del plan de evolución.</div>
      </div>

      <div className="grid-4 mb-lg">
        <StatCard label="Nivel Actual" value={user.level} valueClass="gold" sub={user.rank} pct={67} fillClass="gold" />
        <StatCard label="XP Total" value={user.xp.toLocaleString()} valueClass="accent" sub="+340 hoy" pct={45} fillClass="accent" />
        <div className="card mb-md">
          <div className="card__label">Racha Actual</div>
          <div className="card__value card__value--gold">{user.streak}</div>
          <div className="card__sub">días consecutivos</div>
          <div className="streak-days">
            {user.streakDays.map((d, i) => (
              <div className={`day-dot day-dot--${d.state}`} key={i}>{d.label}</div>
            ))}
          </div>
        </div>
        <StatCard label="Disciplina" value={`${user.discipline}%`} valueClass="teal" sub="Este mes" pct={user.discipline} fillClass="teal" />
      </div>

      <div className="grid-2 mb-lg">
        <div>
          <div className="section-head">
            <div className="section-title">Progreso Semanal</div>
            <span className="section-action">Ver completo <Icon name="arrow-right" size={12} /></span>
          </div>
          <div className="card wc-card">
            <WeekBarChart data={user.weekProgress} />
          </div>
        </div>
        <div>
          <div className="section-head">
            <div className="section-title">Misiones Activas</div>
            <Link className="section-action" to="/misiones">Ver todas <Icon name="arrow-right" size={12} /></Link>
          </div>
          <div>
            {preview.map((m) => (
              <MissionRow key={m.id} mission={m} done={missionsDone.includes(m.id)} onToggle={toggle} />
            ))}
          </div>
        </div>
      </div>

      <div className="section-head"><div className="section-title">Accesos Rápidos</div></div>
      <div className="qa-grid">
        <Link className="qa-card qa-card--gold" to="/misiones">
          <div className="qa-card__glow" />
          <div className="qa-card__icon"><Icon name="bolt" size={20} /></div>
          <div className="qa-card__body">
            <div className="qa-card__tag">MISIONES</div>
            <div className="qa-card__name">Misiones Diarias</div>
            <div className="qa-card__meta"><span className="qa-card__dot" />3 pendientes</div>
          </div>
          <div className="qa-card__arrow">›</div>
          <div className="qa-card__bar" />
        </Link>

        <Link className="qa-card qa-card--purple" to="/academia">
          <div className="qa-card__glow" />
          <div className="qa-card__icon"><Icon name="graduation-cap" size={20} /></div>
          <div className="qa-card__body">
            <div className="qa-card__tag">CONOCIMIENTO</div>
            <div className="qa-card__name">Academia</div>
            <div className="qa-card__meta"><span className="qa-card__dot" />67% progreso</div>
          </div>
          <div className="qa-card__arrow">›</div>
          <div className="qa-card__bar" />
        </Link>

        <Link className="qa-card qa-card--teal" to="/evolucion">
          <div className="qa-card__glow" />
          <div className="qa-card__icon"><Icon name="gem" size={20} /></div>
          <div className="qa-card__body">
            <div className="qa-card__tag">EVOLUCIÓN</div>
            <div className="qa-card__name">Centro Evolución</div>
            <div className="qa-card__meta"><span className="qa-card__dot" />Plan activo</div>
          </div>
          <div className="qa-card__arrow">›</div>
          <div className="qa-card__bar" />
        </Link>

        <Link className="qa-card qa-card--blue" to="/mentor">
          <div className="qa-card__glow" />
          <div className="qa-card__icon"><Icon name="bot" size={20} /></div>
          <div className="qa-card__body">
            <div className="qa-card__tag">INTELIGENCIA</div>
            <div className="qa-card__name">Mentor IA</div>
            <div className="qa-card__meta"><span className="qa-card__dot qa-card__dot--pulse" />24/7 disponible</div>
          </div>
          <div className="qa-card__arrow">›</div>
          <div className="qa-card__bar" />
        </Link>
      </div>
    </>
  );
}
