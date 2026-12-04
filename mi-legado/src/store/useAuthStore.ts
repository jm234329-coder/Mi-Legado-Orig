import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { switchUserData } from './userScope';

export interface Profile {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  rank: string;
  xp: number;
  level: number;
  streak: number;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  initialized: boolean;
  loading: boolean;
  error: string | null;

  init: () => void;
  signUp: (email: string, password: string, name: string) => Promise<{ error: string | null; confirmedImmediately: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  verifySignupCode: (email: string, code: string) => Promise<{ error: string | null }>;
  resendSignupCode: (email: string) => Promise<{ error: string | null }>;
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) return null;
  return data as Profile;
}

let initStarted = false;
let activeUserId: string | null | undefined;

export const useAuthStore = create<AuthState>()((set, get) => ({
  session: null,
  user: null,
  profile: null,
  initialized: false,
  loading: false,
  error: null,

  init: () => {
    if (initStarted) return;
    initStarted = true;

    supabase.auth.getSession().then(({ data: { session } }) => applySession(session));
    supabase.auth.onAuthStateChange((_event, session) => applySession(session));

    function applySession(session: Session | null) {
      const userId = session?.user.id ?? null;
      if (userId !== activeUserId) {
        activeUserId = userId;
        switchUserData(userId);
        set({ profile: null });
      }
      set({ session, user: session?.user ?? null, initialized: true });
      // Fuera del callback: llamar a Supabase dentro de onAuthStateChange puede bloquearlo.
      if (userId) {
        setTimeout(async () => {
          const profile = await fetchProfile(userId);
          if (activeUserId === userId) set({ profile });
        }, 0);
      }
    }
  },

  signUp: async (email, password, name) => {
    set({ loading: true, error: null });
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    // Si la confirmación por email está desactivada en Supabase, signUp
    // ya viene con sesión activa (login inmediato). onAuthStateChange se
    // encarga de actualizar session/user/profile en el store.
    const confirmedImmediately = !!data.session;
    set({ loading: false, error: error?.message ?? null });
    return { error: error?.message ?? null, confirmedImmediately };
  },

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    set({ loading: false, error: error?.message ?? null });
    return { error: error?.message ?? null };
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null, profile: null });
  },

  refreshProfile: async () => {
    const userId = get().user?.id;
    if (!userId) return;
    const profile = await fetchProfile(userId);
    set({ profile });
  },

  verifySignupCode: async (email, code) => {
    set({ loading: true, error: null });
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
    set({ loading: false, error: error?.message ?? null });
    return { error: error?.message ?? null };
  },

  resendSignupCode: async (email) => {
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    return { error: error?.message ?? null };
  },
}));
