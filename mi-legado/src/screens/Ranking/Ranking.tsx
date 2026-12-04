import { content } from '../../data/content';
import { Icon } from '../../components/Icon/Icon';

export function Ranking() {
  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase"><Icon name="trophy" size={13} /> Clasificación Global</div>
        <div className="hero__title">Ranking <span>Guerrero</span></div>
        <div className="hero__desc">Los más disciplinados. Los más constantes. Los que están construyendo su legado.</div>
      </div>
      <div className="grid-2">
        <div>
          <div className="section-head"><div className="section-title">Top Global</div></div>
          {content.ranking.map((r, i) => {
            const pos = i + 1;
            const numClass = pos === 1 ? 'rank__num--gold' : pos === 2 ? 'rank__num--silver' : pos === 3 ? 'rank__num--bronze' : '';
            const rowClass = pos === 1 ? 'rank-row--1st' : pos === 2 ? 'rank-row--2nd' : pos === 3 ? 'rank-row--3rd' : '';
            return (
              <div className={`rank-row ${rowClass}`} key={r.name}>
                <div className={`rank__num ${numClass}`}>{pos}</div>
                <div className="rank__avatar" style={{ background: r.bg, color: r.col }}>{r.name[0]}</div>
                <div className="rank__info">
                  <div className="rank__name">{r.name}</div>
                  <div className="rank__title">{r.rank}</div>
                </div>
                <div className="rank__score">{r.score.toLocaleString()}</div>
              </div>
            );
          })}
        </div>
        <div>
          <div className="section-head"><div className="section-title">Tu Posición</div></div>
          <div className="card mb-md">
            <div className="card__label">Posición global</div>
            <div className="card__value card__value--gold">#47</div>
            <div className="card__sub">de 2,841 guerreros activos</div>
          </div>
          <div className="card card--accent">
            <div className="card__label">Puntuación</div>
            <div className="card__value card__value--accent">8,940</div>
            <div className="card__sub">+340 esta semana</div>
          </div>
        </div>
      </div>
    </>
  );
}
