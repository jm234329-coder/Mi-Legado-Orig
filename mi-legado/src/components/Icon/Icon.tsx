import type { CSSProperties } from 'react';

export type IconName =
  | 'home' | 'bolt' | 'eye' | 'book-open' | 'graduation-cap' | 'library' | 'bot'
  | 'gem' | 'sword' | 'trophy' | 'users' | 'sparkles' | 'flame' | 'warning'
  | 'trending-up' | 'trending-down' | 'target' | 'x-circle' | 'check' | 'check-circle'
  | 'dumbbell' | 'moon' | 'brain' | 'seedling' | 'scale' | 'search' | 'shield'
  | 'flask' | 'activity' | 'refresh' | 'scissors' | 'compass' | 'settings'
  | 'lightbulb' | 'star' | 'rocket' | 'coin' | 'key' | 'puzzle' | 'bar-chart'
  | 'crown' | 'megaphone' | 'lock' | 'unlock' | 'skull' | 'confetti' | 'palette'
  | 'heart' | 'message-circle' | 'sun' | 'stop' | 'arrow-left' | 'arrow-right'
  | 'arrow-up' | 'arrow-down' | 'arrow-up-right' | 'undo' | 'x' | 'plus'
  | 'chevron-right' | 'chevron-left' | 'info' | 'mirror' | 'gauge'
  | 'calendar' | 'save' | 'trash' | 'ladder' | 'flag' | 'edit';

const PATHS: Record<IconName, string> = {
  calendar: 'M4 6h16v15H4z M4 10h16 M8 3v4 M16 3v4',
  save: 'M5 3h11l3 3v15H5z M8 3v5h7V3 M8 21v-7h8v7',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14 M10 11v6 M14 11v6',
  ladder: 'M7 3v18 M17 3v18 M7 7h10 M7 12h10 M7 17h10',
  flag: 'M5 21V4 M5 4h12l-2.5 4.5L17 13H5',
  edit: 'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4',
  home: 'M3 11.5 12 4l9 7.5 M5 10v10h5v-6h4v6h5V10',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6l1-8Z',
  eye: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  'book-open': 'M2 5.5C4 4 8 4 12 5.5 16 4 20 4 22 5.5V19c-2-1.5-6-1.5-10 0-4-1.5-8-1.5-10 0V5.5Z M12 5.5V19',
  'graduation-cap': 'm2 9 10-5 10 5-10 5-10-5Z M6 12v5c0 1.5 3 3 6 3s6-1.5 6-3v-5 M22 9v7',
  library: 'M4 3h4v18H4zM10 3h4v18h-4zM17.5 3.6 21.3 21.2l-3.9.8-3.8-17.6z',
  bot: 'M9 2v3M15 2v3M5 9h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z M9 14h.01M15 14h.01 M8 18h8',
  gem: 'm6 3 4 5-4 6 8 7 8-7-4-6 4-5H6Z M2 8h20 M12 21 8 8h8l-4 13Z',
  sword: 'm14.5 3.5 6 6L9 21l-5 1 1-5 9.5-13.5Z M9 21l-5-5 M17 6l1.5-1.5 M4.5 15.5 2 21l5.5-2.5',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4Z M6 4H3v2a3 3 0 0 0 3 3 M18 4h3v2a3 3 0 0 1-3 3 M12 13v4 M8 21h8 M9 17h6v4H9z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  sparkles: 'M9.5 2 11 7l5 1.5-5 1.5L9.5 15 8 10 3 8.5 8 7l1.5-5Z M18 14l.9 2.6L21.5 17.5l-2.6.9L18 21l-.9-2.6-2.6-.9 2.6-.9L18 14Z',
  flame: 'M12 2s-6 5.5-6 11a6 6 0 0 0 12 0c0-2-1-3.5-2-4.5.5 2-.5 3.5-2 3.5s-2-1.5-1-3C13.5 7 12 4.5 12 2Z',
  warning: 'M12 3 2 20h20L12 3Z M12 10v4 M12 17.5h.01',
  'trending-up': 'M3 17 10 10l4 4 7-7 M17 7h4v4',
  'trending-down': 'M3 7 10 14l4-4 7 7 M17 17h4v-4',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  'x-circle': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M9.5 9.5l5 5m0-5-5 5',
  check: 'M20 6 9 17l-5-5',
  'check-circle': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z m-4-9 3 3 6-6',
  dumbbell: 'M4 9v6M2 10v4M20 9v6M22 10v4M7 12h10 M7 8v8M17 8v8',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z',
  brain: 'M9 2a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3.5 3.5 0 0 0 2 6.5V19a3 3 0 0 0 3 3 3 3 0 0 0 3-3V5a3 3 0 0 0-3-3Z M15 2a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3.5 3.5 0 0 1-2 6.5V19a3 3 0 0 1-3 3',
  seedling: 'M12 22v-8 M12 14c-5 0-8-3-8-8 5 0 8 3 8 8Z M12 12c0-5 3-8 8-8 0 4-2 7-8 8Z',
  scale: 'M12 3v18 M6 8l-4 8a4 4 0 0 0 8 0l-4-8Z M18 8l-4 8a4 4 0 0 0 8 0l-4-8Z M5 8h14 M9 3h6',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z m10 2-4.35-4.35',
  shield: 'M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5l-8-3Z',
  flask: 'M9 2v6L3.5 18a2 2 0 0 0 1.8 3h13.4a2 2 0 0 0 1.8-3L15 8V2 M8 2h8 M7.5 14h9',
  activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
  refresh: 'M21 12a9 9 0 0 1-15.3 6.4L3 16 M3 12a9 9 0 0 1 15.3-6.4L21 8 M3 16v5h5 M16 3h5v5',
  scissors: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M20 4 8.5 15.5 M8.5 8.5 20 20',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z m3-13-2 6-6 2 2-6 6-2Z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15 1.65 1.65 0 0 0 3.09 14H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.2.63.79 1.06 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z',
  lightbulb: 'M9 18h6 M10 22h4 M12 2a7 7 0 0 0-4 12.7c.5.4.9 1.1.9 1.8v.5h6.2v-.5c0-.7.4-1.4.9-1.8A7 7 0 0 0 12 2Z',
  star: 'm12 2 3 7 7 1-5.5 5 1.5 7-6-3.5L6 22l1.5-7L2 10l7-1 3-7Z',
  rocket: 'M4.5 16.5c-1.5 1.5-2 5-2 5s3.5-.5 5-2c.8-.8.8-2.2 0-3-.8-.8-2.2-.8-3 0Z M12 15l-3-3a22 22 0 0 1 9-9c2 0 4 1 5 2s2 3 2 5a22 22 0 0 1-9 9l-3-3Z M9 12 7.5 6.5 12 2 M12 15l5.5 1.5L22 12',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v10 M9 9.5h4a2 2 0 0 1 0 4H9 M9 14.5h4',
  key: 'M15.5 7.5a5 5 0 1 0-3.6 4.8L4 20l-2-2 1-1h2v-2h2v-2l2.7-2.7A5 5 0 0 0 15.5 7.5Z M16 6l1.5 1.5',
  puzzle: 'M14 3a2 2 0 0 1 4 0v1h2a1 1 0 0 1 1 1v2a2 2 0 0 1 0 4v2a1 1 0 0 1-1 1h-2a2 2 0 0 1-4 0h-2a2 2 0 0 1-4 0H6a1 1 0 0 1-1-1v-2a2 2 0 0 1 0-4V6a1 1 0 0 1 1-1h2a2 2 0 0 1 4 0h2z',
  'bar-chart': 'M4 20V10 M11 20V4 M18 20v-7',
  crown: 'm3 19 2-11 5 4 2-6 2 6 5-4 2 11H3Z',
  megaphone: 'M3 10v4h4l6 4V6l-6 4H3Z M17 8a4 4 0 0 1 0 8',
  lock: 'M6 10V7a6 6 0 0 1 12 0v3 M5 10h14v11H5z',
  unlock: 'M6 10V7a6 6 0 0 1 11-3.5 M5 10h14v11H5z',
  skull: 'M12 2a8 8 0 0 0-8 8c0 3 1.5 5 3 6.5V19h2v-2h1.5v2h3v-2H16v2.5c1.5-1.5 3-3.5 3-6.5a8 8 0 0 0-8-8Z M9 11a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z M15 11a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z M10 15h4',
  confetti: 'M4 20 20 4 M9 4l1.5 1.5 M17 12l1.5 1.5 M4 15l1.5 1.5 M13 3l.7 2M3 13l2 .7',
  palette: 'M12 2a10 10 0 1 0 10 10c0-1.1-.9-2-2-2h-2.6c-1 0-1.8-.8-1.8-1.8 0-.5.2-.9.5-1.2.5-.6.9-1.3.9-2.1C17 3.3 14.8 2 12 2Z M7 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM9 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM14.5 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z',
  'message-circle': 'M21 11.5a8.4 8.4 0 0 1-8.5 8.4A8.5 8.5 0 0 1 4 15.9L2 21l5.1-1.9a8.4 8.4 0 0 1 4-1 8.4 8.4 0 0 1 8.4-8.5 8.5 8.5 0 0 1 1.5 1.9Z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M12 1v3M12 20v3M4.2 4.2l2 2M17.8 17.8l2 2M1 12h3M20 12h3M4.2 19.8l2-2M17.8 6.2l2-2',
  stop: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M9 9h6v6H9z',
  'arrow-left': 'M19 12H5 M11 18l-6-6 6-6',
  'arrow-right': 'M5 12h14 M13 6l6 6-6 6',
  'arrow-up': 'M12 19V5 M6 11l6-6 6 6',
  'arrow-down': 'M12 5v14 M6 13l6 6 6-6',
  'arrow-up-right': 'M7 17 17 7 M7 7h10v10',
  undo: 'M3 7v6h6 M3 13a9 9 0 1 0 2.6-6.4L3 9',
  x: 'M18 6 6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  'chevron-right': 'm9 18 6-6-6-6',
  'chevron-left': 'm15 18-6-6 6-6',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 11v6 M12 7.5h.01',
  mirror: 'M4 4h16v16H4z M4 12h16 M8 4v16',
  gauge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 12l4-4 M12 8v1',
};

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 16, strokeWidth = 1.8, className, style }: IconProps) {
  const d = PATHS[name];
  if (!d) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ display: 'inline-block', verticalAlign: '-0.15em', flexShrink: 0, ...style }}
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
