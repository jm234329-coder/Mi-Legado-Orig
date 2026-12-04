import { useState } from 'react';
import { content } from '../../data/content';
import { user } from '../../data/user';
import { useAppStore } from '../../store/useAppStore';
import { useMissionActions } from '../../hooks/useMissionActions';
import { MissionRow } from '../../components/MissionRow/MissionRow';
import { WeeklyMissionCard } from './WeeklyMissionCard';
import { Icon } from '../../components/Icon/Icon';

type Tab = 'hoy' | 'semana' | 'especiales';

const TAB_CONFIG: Record<Tab, { phrase: string; title: string; accent: string; desc: string }> = {
  hoy: { phrase: 'SISTEMA DE MISIONES ACTIVO', title: 'Misiones', accent: 'Diarias', desc: 'Completa misiones para ganar XP, mantener tu racha y avanzar en tu evolución personal.' },
  semana: { phrase: 'CICLO SEMANAL · 7 DÍAS', title: 'Misiones', accent: 'Semanales', desc: 'Misiones de mayor alcance. Construye hábitos sólidos a lo largo de la semana.' },
  especiales: { phrase: 'LOGROS Y RETOS DE ÉLITE', title: 'Misiones', accent: 'Especiales', desc: 'Retos únicos, logros de largo plazo y misiones de evento especial.' },
};

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const TODAY_IDX = 4; // Viernes, fecha de referencia del contenido semanal de ejemplo

const ESPECIALES = [
  { name: 'Alcanza el Nivel 30', cat: 'Evolución', progress: 'Niv. 23 / 30', pct: 77 },
  { name: 'Completa 200 misiones', cat: 'Disciplina', progress: '128 / 200', pct: 64 },
  { name: 'Mantén 30 días de racha', cat: 'Constancia', progress: '14 / 30 días', pct: 47 },
  { name: 'Lee 10 libros en Biblioteca', cat: 'Conocimiento', progress: '2 / 10', pct: 20 },
  { name: 'Alcanza 15,000 XP total', cat: 'Poder', progress: '6,740 / 15,000', pct: 45 },
  { name: 'Publica 20 veces en Comunidad', cat: 'Comunidad', progress: 'Próximamente', pct: 0 },
];

export function Misiones() {
  const [tab, setTab] = useState<Tab>('hoy');
  const cfg = TAB_CONFIG[tab];

  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase">{cfg.phrase}</div>
        <div className="hero__title">{cfg.title} <span>{cfg.accent}</span></div>
        <div className="hero__desc">{cfg.desc}</div>
      </div>

      <div className="tabs">
        <div className={'tab' + (tab === 'hoy' ? ' active' : '')} onClick={() => setTab('hoy')}>Hoy</div>
        <div className={'tab' + (tab === 'semana' ? ' active' : '')} onClick={() => setTab('semana')}>Semana</div>
        <div className={'tab' + (tab === 'especiales' ? ' active' : '')} onClick={() => setTab('especiales')}>Especiales</div>
      </div>

      {tab === 'hoy' && <TabHoy />}
      {tab === 'semana' && <TabSemana />}
      {tab === 'especiales' && (
        <div className="grid-3">
          {ESPECIALES.map((e) => (
            <div className="card" style={{ opacity: e.pct ? 1 : 0.45 }} key={e.name}>
              <div className="card__label">{e.cat}</div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', margin: '8px 0 4px' }}>{e.name}</div>
              <div className="card__sub">{e.progress}</div>
              <div className="prog-bar mt-sm"><div className="prog-fill prog-fill--accent" style={{ width: `${e.pct}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function TabHoy() {
  const missionsDone = useAppStore((s) => s.missionsDone);
  const { toggle } = useMissionActions();
  const totalXP = content.missions.reduce((a, m) => a + m.xp, 0);
  const doneMissions = content.missions.filter((m) => missionsDone.includes(m.id));
  const done = doneMissions.length;
  const total = content.missions.length;
  const pct = Math.round((done / total) * 100);
  const xpEarned = doneMissions.reduce((acc, m) => acc + m.xp, 0);
  const obligPending = content.missions.filter((m) => m.type === 'Obligatoria' && !missionsDone.includes(m.id)).length;

  return (
    <div className="grid-2">
      <div>
        <div className="section-head"><div className="section-title">Misiones Activas</div></div>
        <div>
          {content.missions.map((m) => (
            <MissionRow key={m.id} mission={m} done={missionsDone.includes(m.id)} onToggle={toggle} />
          ))}
        </div>
      </div>
      <div>
        <div className="section-head"><div className="section-title">Progreso del Día</div></div>
        <div className="card mb-md">
          <div className="card__label">Misiones completadas</div>
          <div className="card__value card__value--gold">{done} / {total}</div>
          <div className="prog-bar mt-sm"><div className="prog-fill prog-fill--gold" style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="card card--accent mb-md">
          <div className="card__label">XP ganado hoy</div>
          <div className="card__value card__value--accent">{xpEarned}</div>
          <div className="card__sub">de {totalXP} posibles</div>
        </div>
        <div className="card">
          <div className="card__label">Estado de racha</div>
          <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 8, lineHeight: 1.7 }}>
            Completa al menos 3 misiones obligatorias para mantener tu racha de{' '}
            <strong style={{ color: 'var(--gold)' }}>{user.streak} días</strong>.
          </div>
          {obligPending === 0 ? (
            <div style={{ marginTop: 12, padding: 10, background: 'rgba(77,255,184,.06)', border: '1px solid rgba(77,255,184,.2)', borderRadius: 'var(--radius-sm)', fontSize: '0.6875rem', color: 'var(--teal)' }}>
              <Icon name="check" size={12} /> Todas las misiones obligatorias completadas
            </div>
          ) : (
            <div style={{ marginTop: 12, padding: 10, background: 'var(--red-soft)', border: '1px solid rgba(255,51,102,.2)', borderRadius: 'var(--radius-sm)', fontSize: '0.6875rem', color: 'var(--red)' }}>
              Quedan {obligPending} misión{obligPending > 1 ? 'es' : ''} obligatoria{obligPending > 1 ? 's' : ''} pendiente{obligPending > 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TabSemana() {
  const weeklyDone = useAppStore((s) => s.weeklyDone);
  const weeklyFailed = useAppStore((s) => s.weeklyFailed);
  const { toggleWeekly } = useMissionActions();

  const missions = content.weeklyMissions;
  const totalXP = missions.reduce((a, m) => a + m.xp, 0);
  const doneList = missions.filter((m) => weeklyDone.includes(m.id));
  const failedList = missions.filter((m) => weeklyFailed.includes(m.id));
  const doneXP = doneList.reduce((a, m) => a + m.xp, 0);
  const donePct = Math.round((doneList.length / missions.length) * 100);
  const daysLeft = 6 - TODAY_IDX;
  const dates = ['02 Jun', '03 Jun', '04 Jun', '05 Jun', '06 Jun', '07 Jun', '08 Jun'];

  return (
    <div style={{ position: 'relative' }}>
      <div className="semana-header">
        <div className="semana-header__info">
          <div className="semana-header__label">SEMANA ACTUAL</div>
          <div className="semana-header__range">02 Jun – 08 Jun · 2026</div>
        </div>
        <div className="semana-header__days">
          {DAY_LABELS.map((l, i) => {
            const isDone = missions.filter((m) => m.dayIndex === i).every((m) => weeklyDone.includes(m.id));
            const isFailed = i < TODAY_IDX && !isDone;
            const isToday = i === TODAY_IDX;
            const isFuture = i > TODAY_IDX;
            const cls = isFuture ? 'day-chip day-chip--future'
              : isToday ? 'day-chip day-chip--today'
              : isDone ? 'day-chip day-chip--done'
              : isFailed ? 'day-chip day-chip--failed'
              : 'day-chip day-chip--partial';
            return <div className={cls} title={DAYS[i]} key={l + i}>{l}</div>;
          })}
        </div>
      </div>

      <div className="semana-stats mb-lg">
        <div className="semana-stat">
          <div className="semana-stat__val">{doneList.length}<span>/{missions.length}</span></div>
          <div className="semana-stat__label">MISIONES</div>
        </div>
        <div className="semana-stat">
          <div className="semana-stat__val semana-stat__val--gold">{doneXP.toLocaleString()}<span>XP</span></div>
          <div className="semana-stat__label">GANADOS</div>
        </div>
        <div className="semana-stat">
          <div className="semana-stat__val semana-stat__val--teal">{donePct}%</div>
          <div className="semana-stat__label">COMPLETADO</div>
        </div>
        <div className="semana-stat">
          <div className="semana-stat__val semana-stat__val--accent">{daysLeft}</div>
          <div className="semana-stat__label">DÍAS REST.</div>
        </div>
        <div className="semana-stat semana-stat--xp-total">
          <div className="semana-xp-bar"><div className="semana-xp-fill" style={{ width: `${donePct}%` }} /></div>
          <div className="semana-xp-labels">
            <span>{doneXP.toLocaleString()} XP</span>
            <span>{totalXP.toLocaleString()} XP</span>
          </div>
        </div>
      </div>

      <div className="section-head mb-md">
        <div className="section-title">Misiones de la Semana</div>
        <span className="section-action">{totalXP.toLocaleString()} XP en juego</span>
      </div>

      <div className="semana-days-grid">
        {DAYS.map((day, i) => {
          const dayMissions = missions.filter((m) => m.dayIndex === i);
          const doneMissions = dayMissions.filter((m) => weeklyDone.includes(m.id));
          const allDone = dayMissions.length > 0 && doneMissions.length === dayMissions.length;
          const isPast = i < TODAY_IDX;
          const isToday = i === TODAY_IDX;
          const isFuture = i > TODAY_IDX;
          const delayMs = i * 70;

          const stateClass = isToday ? 'semana-day-card--today'
            : isFuture ? 'semana-day-card--future'
            : allDone ? 'semana-day-card--done'
            : isPast ? 'semana-day-card--failed'
            : '';
          const badgeCls = isToday ? 'semana-day__badge--today'
            : isFuture ? 'semana-day__badge--future'
            : allDone ? 'semana-day__badge--done'
            : 'semana-day__badge--failed';
          const badgeTxt = isToday ? 'HOY' : isFuture ? `D${i + 1}` : allDone ? <Icon name="check" size={11} /> : <Icon name="x" size={11} />;
          const earnedXP = doneMissions.reduce((a, m) => a + m.xp, 0);
          const dayTotalXP = dayMissions.reduce((a, m) => a + m.xp, 0);

          return (
            <div className={`semana-day-card ${stateClass}`} style={{ animationDelay: `${delayMs}ms` }} key={day}>
              <div className="semana-day__header">
                <div>
                  <div className="semana-day__name">{day.slice(0, 3).toUpperCase()}</div>
                  <div className="semana-day__date">{dates[i]}</div>
                </div>
                <div className={`semana-day__badge ${badgeCls}`}>{badgeTxt}</div>
              </div>
              <div className="semana-day__missions">
                {dayMissions.map((m) => (
                  <WeeklyMissionCard
                    key={m.id}
                    mission={m}
                    done={weeklyDone.includes(m.id)}
                    failed={weeklyFailed.includes(m.id)}
                    interactive={isToday || isFuture}
                    onToggle={toggleWeekly}
                  />
                ))}
              </div>
              <div className="semana-day__xp">
                <span className="semana-day__xp-earned">{earnedXP} XP</span>
                <span className="semana-day__xp-total">/ {dayTotalXP}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid-2 mt-lg">
        <div>
          <div className="section-head">
            <div className="section-title semana-title--done">Historial Completadas</div>
            <span className="semana-badge semana-badge--done">{doneList.length}</span>
          </div>
          {doneList.length === 0 ? (
            <div className="semana-empty">Aún no has completado misiones semanales.</div>
          ) : (
            <div className="hist-section">
              <div className="hist-timeline">
                {doneList.map((m, i) => <HistItem mission={m} type="done" delay={i * 80} key={m.id} />)}
              </div>
            </div>
          )}
        </div>
        <div>
          <div className="section-head">
            <div className="section-title semana-title--failed">Historial Fallidas</div>
            <span className="semana-badge semana-badge--failed">{failedList.length}</span>
          </div>
          {failedList.length === 0 ? (
            <div className="semana-empty semana-empty--good">Sin misiones fallidas esta semana.</div>
          ) : (
            <div className="hist-section">
              <div className="hist-timeline hist-timeline--failed">
                {failedList.map((m, i) => <HistItem mission={m} type="failed" delay={i * 80} key={m.id} />)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HistItem({ mission, type, delay }: { mission: (typeof content.weeklyMissions)[number]; type: 'done' | 'failed'; delay: number }) {
  const isDone = type === 'done';
  return (
    <div className={`hist-item hist-item--${type}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="hist-item__icon">{isDone ? <Icon name="check" size={12} /> : <Icon name="x" size={12} />}</div>
      <div className="hist-item__body">
        <div className="hist-item__name">{mission.name}</div>
        <div className="hist-item__meta-row">
          <span className="hist-item__day-pill">{mission.day} · {mission.date}</span>
          <span className="hist-item__cat-pill">{mission.category}</span>
        </div>
      </div>
      <div className="hist-item__xp">
        <span className="hist-item__xp-val">{isDone ? '+' : '−'}{mission.xp}</span>
        <span className="hist-item__xp-label">XP</span>
      </div>
    </div>
  );
}
