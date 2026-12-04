import { content } from '../../data/content';
import { useAppStore } from '../../store/useAppStore';
import { useNotifications } from '../../components/Notifications/NotificationsProvider';
import { Icon } from '../../components/Icon/Icon';

export function Temas() {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const notify = useNotifications();

  const apply = (id: string) => {
    setTheme(id);
    notify('palette', 'Tema Aplicado', `¡${id.replace(/-/g, ' ').toUpperCase()} activado!`);
  };

  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase">PERSONALIZACIÓN</div>
        <div className="hero__title">Temas <span>Inmersivos</span></div>
        <div className="hero__desc">Cada tema transforma completamente tu experiencia. Fondos, efectos, partículas, tipografía, iconografía.</div>
      </div>
      <div className="temas-grid">
        {content.themes.map((t) => {
          const isSelected = theme === t.id;
          return (
            <div
              key={t.id}
              className={'theme-card' + (isSelected ? ' theme-card--selected' : '')}
              style={{ background: t.bg, borderColor: t.border }}
              onClick={() => apply(t.id)}
            >
              <div className="theme-card__name" style={{ color: t.colors[1] }}>{t.name}</div>
              <div className="theme-card__desc">{t.desc}</div>
              <div className="theme-dots">
                {t.colors.map((c, i) => <div className="theme-dot" style={{ background: c }} key={i} />)}
              </div>
              {isSelected && (
                <div style={{ marginTop: 'var(--space-sm)', fontSize: '0.5625rem', color: 'var(--gold)', letterSpacing: '0.15em' }}>
                  <Icon name="check" size={10} /> ACTIVO
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
