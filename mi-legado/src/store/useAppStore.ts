import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { user } from '../data/user';
import type { DiaryEntry } from '../data/types';
import type { IconName } from '../components/Icon/Icon';

export interface ChatMessage {
  type: 'user' | 'ai';
  text: string;
}

export interface Mood {
  icon: IconName;
  label: string;
}

interface AppState {
  theme: string;
  xp: number;
  missionsDone: string[];
  weeklyDone: string[];
  weeklyFailed: string[];
  diaryEntries: DiaryEntry[];
  currentMood: Mood;
  chatHistory: ChatMessage[];
  avatar: string | null;

  setTheme: (id: string) => void;
  addXP: (amount: number) => void;
  toggleMission: (id: string) => 'marked' | 'unmarked';
  toggleWeeklyMission: (id: string) => 'marked' | 'unmarked';
  addDiaryEntry: (entry: DiaryEntry) => void;
  setCurrentMood: (mood: Mood) => void;
  addChatMessage: (msg: ChatMessage) => void;
  setAvatar: (dataUrl: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'default',
      xp: user.xp,
      missionsDone: ['m5'],
      weeklyDone: ['w1', 'w2', 'w3', 'w5', 'w7'],
      weeklyFailed: ['w4', 'w6', 'w8'],
      diaryEntries: [],
      currentMood: { icon: 'flame', label: 'Motivado' },
      chatHistory: [],
      avatar: null,

      setTheme: (id) => {
        set({ theme: id });
        document.body.setAttribute('data-theme', id);
      },

      addXP: (amount) => set((s) => ({ xp: Math.max(0, s.xp + amount) })),

      toggleMission: (id) => {
        const done = get().missionsDone.includes(id);
        set((s) => ({
          missionsDone: done ? s.missionsDone.filter((m) => m !== id) : [...s.missionsDone, id],
        }));
        return done ? 'unmarked' : 'marked';
      },

      toggleWeeklyMission: (id) => {
        const done = get().weeklyDone.includes(id);
        if (done) {
          set((s) => ({ weeklyDone: s.weeklyDone.filter((m) => m !== id) }));
          return 'unmarked';
        }
        set((s) => ({
          weeklyDone: [...s.weeklyDone, id],
          weeklyFailed: s.weeklyFailed.filter((m) => m !== id),
        }));
        return 'marked';
      },

      addDiaryEntry: (entry) => set((s) => ({ diaryEntries: [entry, ...s.diaryEntries] })),
      setCurrentMood: (mood) => set({ currentMood: mood }),
      addChatMessage: (msg) => set((s) => ({ chatHistory: [...s.chatHistory, msg] })),
      setAvatar: (dataUrl) => set({ avatar: dataUrl }),
    }),
    { name: 'ml_app_state' }
  )
);
