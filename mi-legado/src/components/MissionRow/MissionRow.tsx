import type { Mission } from '../../data/types';
import { Icon } from '../Icon/Icon';

interface Props {
  mission: Mission;
  done: boolean;
  onToggle: (mission: Mission) => void;
}

export function MissionRow({ mission, done, onToggle }: Props) {
  return (
    <div className={'mission' + (done ? ' mission--done' : '')} style={{ cursor: 'pointer' }} onClick={() => onToggle(mission)}>
      <div className="mission__check">{done ? <Icon name="check" /> : ''}</div>
      <div className="mission__body">
        <div className="mission__name">{mission.name}</div>
        <div className="mission__category">{mission.category} · {mission.type}</div>
      </div>
      <div className="mission__xp">+{mission.xp} XP</div>
    </div>
  );
}
