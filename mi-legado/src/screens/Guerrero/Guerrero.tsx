import { user } from '../../data/user';
import { content } from '../../data/content';
import { Icon } from '../../components/Icon/Icon';

export function Guerrero() {
  return (
    <div className="grid-2 mb-lg">
      <div className="warrior-card">
        <div style={{ fontSize: '0.5625rem', letterSpacing: '0.3em', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
          NIVEL DE EVOLUCIÓN
        </div>
        <div className="warrior__level">{user.level}</div>
        <div className="warrior__class">CENTINELA DE LA SOMBRA</div>
        <div style={{ fontSize: '0.6875rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
          {user.xp.toLocaleString()} / {user.xpNext.toLocaleString()} XP para Nivel {user.level + 1}
        </div>
        <div className="warrior-xp-bar"><div className="warrior-xp-fill" /></div>
        <div className="warrior-stats-row">
          <div><div className="warrior-stat__val text-gold">{user.stats.achievements}</div><div className="warrior-stat__key">Logros</div></div>
          <div><div className="warrior-stat__val text-accent">{user.stats.missions}</div><div className="warrior-stat__key">Misiones</div></div>
          <div><div className="warrior-stat__val text-teal">{user.streak}</div><div className="warrior-stat__key">Racha</div></div>
        </div>
      </div>
      <div className="card">
        <div className="section-title mb-md">Insignias Ganadas</div>
        <div className="badges-grid">
          {content.badges.map((b, i) => (
            <div className={`badge-item badge-item--${b.earned ? 'earned' : 'locked'}`} title={b.name} key={i}>
              <span><Icon name={b.icon} size={16} /></span>
              <span className="badge__name">{b.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
