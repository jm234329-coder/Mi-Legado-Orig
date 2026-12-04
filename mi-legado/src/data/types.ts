import type { IconName } from '../components/Icon/Icon';

export interface NavItem {
  id: string;
  icon: IconName;
  label: string;
  stage: string;
  badge?: number;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export interface Mission {
  id: string;
  name: string;
  category: string;
  type: 'Obligatoria' | 'Opcional';
  xp: number;
  done: boolean;
}

export interface WeeklyMission {
  id: string;
  dayIndex: number;
  day: string;
  date: string;
  name: string;
  category: string;
  type: 'Obligatoria' | 'Opcional' | 'Épica';
  xp: number;
  related: string | null;
  isPast: boolean;
}

export interface Habit {
  name: string;
  days: number[];
}

export interface Diagnosis {
  icon: IconName;
  text: string;
  color: string;
}

export interface DiaryEntrySample {
  date: string;
  mood: IconName;
  moodLabel: string;
  text: string;
  color: string;
}

export interface DiaryEntry {
  date: string;
  mood: IconName;
  moodLabel: string;
  text: string;
  color: string;
}

export interface Lesson {
  id: string;
  title: string;
  content: string;
}

export interface Course {
  id: string;
  name: string;
  icon: IconName;
  duration: string;
  xp: number;
  desc: string;
  lessons: Lesson[];
}

export interface AcademiaLevel {
  id: string;
  level: number;
  icon: IconName;
  label: string;
  color: string;
  gradient: string;
  tagline: string;
  desc: string;
  xpTotal: number;
  courses: Course[];
}

export interface Book {
  status: string;
  statusColor: string;
  title: string;
  author: string;
  pct: number;
  fill: string;
  pctLabel: string;
  pctColor: string;
  fav?: boolean;
}

export interface RadarAlert {
  icon: IconName;
  text: string;
  color: string;
  bg: string;
}

export interface Badge {
  icon: IconName;
  name: string;
  earned: boolean;
}

export interface RankingEntry {
  name: string;
  rank: string;
  score: number;
  bg: string;
  col: string;
}

export interface CommunityPost {
  user: string;
  badge: string;
  badgeColor: string;
  bg: string;
  time: string;
  text: string;
  likes: number;
  comments: number;
}

export interface HallEntry {
  name: string;
  rank: string;
  score: string;
  bg: string;
  icon: IconName;
  col: string;
}

export interface Theme {
  id: string;
  name: string;
  desc: string;
  colors: [string, string, string];
  bg: string;
  border: string;
  selected?: boolean;
}

export interface ContentData {
  nav: NavSection[];
  missions: Mission[];
  weeklyMissions: WeeklyMission[];
  habits: Habit[];
  diagnoses: Diagnosis[];
  diaryEntries: DiaryEntrySample[];
  academiaLevels: AcademiaLevel[];
  books: Book[];
  mentorResponses: Record<string, string>;
  mentorQuickQuestions: string[];
  radarAlerts: RadarAlert[];
  badges: Badge[];
  ranking: RankingEntry[];
  communityPosts: CommunityPost[];
  hall: HallEntry[];
  themes: Theme[];
}

export interface StreakDay {
  label: string;
  state: 'done' | 'today' | 'miss';
}

export interface UserData {
  name: string;
  avatar: string;
  level: number;
  rank: string;
  xp: number;
  xpNext: number;
  streak: number;
  discipline: number;
  stats: {
    missions: number;
    achievements: number;
    hoursStudied: number;
    consistency: number;
  };
  weekProgress: number[];
  evolution: {
    capital: number;
    riskPct: number;
    dailyGoal: number;
    weekGoal: number;
    monthGoal: number;
    dailyDone: number;
    weekDone: number;
    monthDone: number;
    planScore: number;
  };
  streakDays: StreakDay[];
}
