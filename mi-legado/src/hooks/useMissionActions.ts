import { useAppStore } from '../store/useAppStore';
import { useNotifications } from '../components/Notifications/NotificationsProvider';
import type { Mission, WeeklyMission } from '../data/types';

export function useMissionActions() {
  const toggleMission = useAppStore((s) => s.toggleMission);
  const toggleWeeklyMission = useAppStore((s) => s.toggleWeeklyMission);
  const addXP = useAppStore((s) => s.addXP);
  const notify = useNotifications();

  const toggle = (mission: Mission) => {
    const result = toggleMission(mission.id);
    if (result === 'marked') {
      addXP(mission.xp);
      notify('check', 'Misión Completada', `+${mission.xp} XP ganados`);
    } else {
      addXP(-mission.xp);
      notify('undo', 'Misión Desmarcada', `−${mission.xp} XP revertidos`);
    }
  };

  const toggleWeekly = (mission: WeeklyMission) => {
    const result = toggleWeeklyMission(mission.id);
    if (result === 'marked') {
      addXP(mission.xp);
      notify('check', 'Misión Semanal', `+${mission.xp} XP — ${mission.name.slice(0, 30)}...`);
    } else {
      addXP(-mission.xp);
      notify('undo', 'Misión Desmarcada', `−${mission.xp} XP revertidos`);
    }
  };

  return { toggle, toggleWeekly };
}
