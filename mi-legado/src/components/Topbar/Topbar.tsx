import { useLocation } from 'react-router-dom';
import { content } from '../../data/content';
import { user } from '../../data/user';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: Props) {
  const location = useLocation();
  const xp = useAppStore((s) => s.xp);
  const screenId = location.pathname.replace('/', '') || 'inicio';
  const allItems = content.nav.flatMap((s) => s.items);
  const item = screenId === 'temas'
    ? { id: 'temas', label: 'Temas Inmersivos', stage: 'PERSONALIZACIÓN' }
    : allItems.find((i) => i.id === screenId);

  return (
    <header className="topbar" id="topbar">
      <div className="topbar__left">
        <button className="topbar__menu-btn" onClick={onMenuClick} aria-label="Abrir menú">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <span className="stage-tag">{item?.stage ?? 'EL DESPERTAR'}</span>
        <h1 className="page-title">{item?.label ?? 'Centro de Mando'}</h1>
      </div>
      <div className="topbar__right">
        <div className="stat-pill">
          <span className="stat-pill__label">RACHA</span> <span className="stat-pill__val">{user.streak}</span>{' '}
          <span className="stat-pill__unit">días</span>
        </div>
        <div className="stat-pill">
          <span className="stat-pill__val">{xp.toLocaleString()}</span> <span className="stat-pill__unit">XP</span>
        </div>
        <div className="stat-pill">
          <span className="stat-pill__label">NIV.</span> <span className="stat-pill__val">{user.level}</span>
        </div>
      </div>
    </header>
  );
}
