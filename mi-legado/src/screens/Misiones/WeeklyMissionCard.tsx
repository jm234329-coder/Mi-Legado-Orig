import type { WeeklyMission } from '../../data/types';
import { Icon } from '../../components/Icon/Icon';

interface Props {
  mission: WeeklyMission;
  done: boolean;
  failed: boolean;
  interactive: boolean;
  onToggle: (mission: WeeklyMission) => void;
}

export function WeeklyMissionCard({ mission, done, failed, interactive, onToggle }: Props) {
  const isEpic = mission.type === 'Épica';
  const clickable = interactive && !failed;

  return (
    <div
      className={'semana-mission' + (done ? ' semana-mission--done' : '') + (failed ? ' semana-mission--failed' : '') + (isEpic ? ' semana-mission--epic' : '')}
      style={clickable ? { cursor: 'pointer' } : undefined}
      title={clickable ? (done ? 'Clic para desmarcar' : 'Clic para completar') : undefined}
      onClick={clickable ? () => onToggle(mission) : undefined}
    >
      <div className="semana-mission__header">
        <div className="semana-mission__check">{done ? <Icon name="check" size={13} /> : failed ? <Icon name="x" size={13} /> : ''}</div>
        <div className={`semana-mission__type-pill semana-mission__type-pill--${mission.type === 'Épica' ? 'epic' : mission.type === 'Obligatoria' ? 'oblig' : 'opt'}`}>
          {mission.type}
        </div>
      </div>
      <div className="semana-mission__name">{mission.name}</div>
      <div className="semana-mission__xp-row">
        <div className={'semana-mission__xp' + (isEpic ? ' semana-mission__xp--epic' : '')}>
          <span className="semana-mission__xp-plus">+</span>{mission.xp} <span className="semana-mission__xp-label">XP</span>
        </div>
      </div>
      <div className="semana-mission__meta">
        {mission.category}{mission.related ? <> · <span className="semana-mission__related"><Icon name="arrow-up-right" size={11} /> {mission.related}</span></> : null}
      </div>
    </div>
  );
}
