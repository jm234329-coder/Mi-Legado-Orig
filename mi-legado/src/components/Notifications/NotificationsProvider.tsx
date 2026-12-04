import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '../Icon/Icon';

interface Notif {
  id: number;
  icon: IconName;
  title: string;
  text: string;
  leaving: boolean;
}

type ShowFn = (icon: IconName, title: string, text: string, duration?: number) => void;

const NotificationsContext = createContext<ShowFn | null>(null);

export function useNotifications(): ShowFn {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const idRef = useRef(0);

  const show = useCallback<ShowFn>((icon, title, text, duration = 4000) => {
    const id = ++idRef.current;
    setNotifs((n) => [...n, { id, icon, title, text, leaving: false }]);

    setTimeout(() => {
      setNotifs((n) => n.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
      setTimeout(() => {
        setNotifs((n) => n.filter((x) => x.id !== id));
      }, 300);
    }, duration);
  }, []);

  return (
    <NotificationsContext.Provider value={show}>
      {children}
      <div id="notifyContainer" role="status" aria-live="polite">
        {notifs.map((n) => (
          <div
            key={n.id}
            className="notif"
            style={n.leaving ? { animation: 'slideOutRight 0.3s ease forwards' } : undefined}
          >
            <span className="notif__icon"><Icon name={n.icon} size={18} /></span>
            <div className="notif__body">
              <div className="notif__title">{n.title}</div>
              <div className="notif__text">{n.text}</div>
            </div>
          </div>
        ))}
      </div>
    </NotificationsContext.Provider>
  );
}
