import { content } from '../../data/content';
import { Icon } from '../../components/Icon/Icon';

export function Hall() {
  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase"><Icon name="sparkles" size={13} /> Los más grandes de todos los tiempos</div>
        <div className="hero__title">Hall de <span>Leyendas</span></div>
        <div className="hero__desc">Aquí viven los guerreros que construyeron algo extraordinario. ¿Serás uno de ellos?</div>
      </div>
      <div className="grid-3">
        {content.hall.map((l, i) => (
          <div className="legend-card" key={i}>
            <div className="legend__avatar" style={{ background: l.bg, color: l.col }}><Icon name={l.icon} size={22} /></div>
            <div className="legend__name">{l.name}</div>
            <div className="legend__rank">{l.rank}</div>
            <div className="legend__score">{l.score}</div>
            <div className="legend__label">puntos de legado</div>
          </div>
        ))}
      </div>
    </>
  );
}
