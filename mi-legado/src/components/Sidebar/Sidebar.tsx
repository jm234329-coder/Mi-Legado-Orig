import { useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { content } from '../../data/content';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { getPctToNextLevel } from '../../lib/xp';
import { useNotifications } from '../Notifications/NotificationsProvider';
import { Icon } from '../Icon/Icon';

interface Props {
  open: boolean;
  onNavigate: () => void;
}

export function Sidebar({ open, onNavigate }: Props) {
  const avatar = useAppStore((s) => s.avatar);
  const setAvatar = useAppStore((s) => s.setAvatar);
  const xp = useAppStore((s) => s.xp);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const notify = useNotifications();
  const navigate = useNavigate();
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);

  const displayName = profile?.name ?? 'Guerrero';
  const displayRank = profile?.rank ?? 'Centinela III';
  const xpPct = getPctToNextLevel(xp);
  const initials = displayName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const onAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setAvatar(dataUrl);
      notify('check', 'Perfil Actualizado', 'Foto de perfil guardada correctamente');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <aside className={'sidebar' + (open ? ' sidebar--open' : '')} id="sidebar">
      <div className="sidebar__logo">
        <div className="logo__title">MI LEGADO</div>
        <div className="logo__sub">Sistema de Evolución</div>
        <div className="logo__line" />
      </div>

      <div className="sidebar__user">
        <div
          className="user__avatar"
          title="Cambiar foto de perfil"
          onClick={() => fileInputRef.current?.click()}
        >
          {!avatar && <span className="user__avatar-initials">{initials}</span>}
          {avatar && <img className="user__avatar-img" src={avatar} alt="Foto de perfil" />}
          <div className="user__avatar-edit">+</div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={onAvatarChange}
        />
        <div className="user__info">
          <div className="user__name">{displayName}</div>
          <div className="user__rank">{displayRank}</div>
          <div className="xp-bar">
            <div className="xp-bar__fill" style={{ width: `${xpPct}%` }} />
          </div>
        </div>
      </div>

      <nav className="sidebar__nav">
        {content.nav.map((section) => (
          <div className="nav__section" key={section.label}>
            <div className="nav__label">{section.label}</div>
            {section.items.map((item) => (
              <NavLink
                key={item.id}
                to={`/${item.id}`}
                className={({ isActive }) => 'nav__item' + (isActive ? ' active' : '')}
                onClick={onNavigate}
              >
                <span className="nav__icon"><Icon name={item.icon} size={15} /></span>
                <span>{item.label}</span>
                {item.badge ? <span className="nav__badge">{item.badge}</span> : null}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar__footer">
        <NavLink to="/temas" className="btn-themes" onClick={onNavigate}>
          TEMAS INMERSIVOS
        </NavLink>
        <button className="btn-themes" style={{ marginTop: 8, color: 'var(--red)' }} onClick={handleSignOut}>
          CERRAR SESIÓN
        </button>
        <div className="sidebar__version">v2.0.0 · Build 2026</div>
      </div>
    </aside>
  );
}
