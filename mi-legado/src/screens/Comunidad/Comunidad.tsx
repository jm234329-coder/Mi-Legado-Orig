import { useRef } from 'react';
import { content } from '../../data/content';
import { useAppStore } from '../../store/useAppStore';
import { useNotifications } from '../../components/Notifications/NotificationsProvider';
import { Icon } from '../../components/Icon/Icon';

export function Comunidad() {
  const addXP = useAppStore((s) => s.addXP);
  const notify = useNotifications();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const publish = () => {
    const val = textRef.current?.value.trim();
    if (!val) {
      notify('warning', 'Comunidad', 'Escribe algo primero');
      return;
    }
    if (textRef.current) textRef.current.value = '';
    addXP(100);
    notify('users', 'Comunidad', '¡Publicación compartida! +100 XP');
  };

  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase"><Icon name="users" size={13} /> Red de Guerreros</div>
        <div className="hero__title">La <span>Comunidad</span></div>
        <div className="hero__desc">Comparte tu progreso, inspira a otros y aprende de los que van más adelante que tú.</div>
      </div>
      <div className="grid-2">
        <div>
          <div className="section-head"><div className="section-title">Feed de la Comunidad</div></div>
          {content.communityPosts.map((p, i) => (
            <div className="post" key={i}>
              <div className="post__header">
                <div className="post__avatar" style={{ background: p.bg, color: p.badgeColor }}>{p.user[0]}</div>
                <div className="post__meta">
                  <div className="post__user">{p.user}</div>
                  <div className="post__time">{p.time}</div>
                </div>
                <div className="post__badge" style={{ color: p.badgeColor, borderColor: p.badgeColor }}>{p.badge}</div>
              </div>
              <div className="post__content">{p.text}</div>
              <div className="post__actions">
                <div className="post__action" onClick={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--gold)'; }}><Icon name="heart" size={12} /> {p.likes}</div>
                <div className="post__action" onClick={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--accent)'; }}><Icon name="message-circle" size={12} /> {p.comments}</div>
                <div className="post__action" onClick={() => notify('bolt', 'XP', '¡+20 XP por interactuar!')}><Icon name="bolt" size={12} /> XP</div>
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="section-head"><div className="section-title">Nueva Publicación</div></div>
          <div className="card">
            <textarea ref={textRef} style={{ width: '100%', height: 100, fontSize: '0.8125rem', lineHeight: 1.7 }} placeholder="Comparte tu logro, reflexión o aprendizaje del día..." />
            <button className="btn btn--gold mt-md" onClick={publish}>PUBLICAR &nbsp;+100 XP</button>
          </div>
        </div>
      </div>
    </>
  );
}
