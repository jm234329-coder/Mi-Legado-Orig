import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';

export interface EvolutionPlan {
  id: string;
  user_id: string;
  name: string | null;
  initial_capital: number;
  daily_pct: number;
  start_date: string; // yyyy-MM-dd
  end_date: string;
  target_capital: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EvolutionRecord {
  id: string;
  plan_id: string;
  user_id: string;
  record_date: string; // yyyy-MM-dd
  amount: number;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewPlanInput {
  name: string | null;
  initial_capital: number;
  daily_pct: number;
  start_date: string;
  end_date: string;
  target_capital: number | null;
}

interface EvolutionPlanState {
  plan: EvolutionPlan | null;
  records: EvolutionRecord[];
  loading: boolean;
  initialized: boolean;
  error: string | null;

  loadPlan: () => Promise<void>;
  createPlan: (input: NewPlanInput) => Promise<{ error: string | null }>;
  upsertRecord: (date: string, amount: number, note?: string | null) => Promise<{ error: string | null }>;
  deleteRecord: (date: string) => Promise<void>;
  resetPlan: () => Promise<void>;
}

export const useEvolutionPlanStore = create<EvolutionPlanState>()((set, get) => ({
  plan: null,
  records: [],
  loading: false,
  initialized: false,
  error: null,

  loadPlan: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) { set({ initialized: true }); return; }

    set({ loading: true });
    const { data: plan } = await supabase
      .from('evolution_plans')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!plan) {
      set({ plan: null, records: [], loading: false, initialized: true });
      return;
    }

    const { data: records } = await supabase
      .from('evolution_records')
      .select('*')
      .eq('plan_id', plan.id)
      .order('record_date', { ascending: true });

    set({ plan, records: records ?? [], loading: false, initialized: true });
  },

  createPlan: async (input) => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return { error: 'Tenés que iniciar sesión.' };

    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from('evolution_plans')
      .insert({ ...input, user_id: userId })
      .select()
      .single();

    if (error) {
      set({ loading: false, error: error.message });
      return { error: error.message };
    }

    set({ plan: data, records: [], loading: false });
    return { error: null };
  },

  upsertRecord: async (date, amount, note = null) => {
    const plan = get().plan;
    const userId = useAuthStore.getState().user?.id;
    if (!plan || !userId) return { error: 'No hay un plan activo.' };

    const { data, error } = await supabase
      .from('evolution_records')
      .upsert(
        { plan_id: plan.id, user_id: userId, record_date: date, amount, note },
        { onConflict: 'plan_id,record_date' }
      )
      .select()
      .single();

    if (error) return { error: error.message };

    set((s) => ({
      records: [...s.records.filter((r) => r.record_date !== date), data].sort((a, b) =>
        a.record_date.localeCompare(b.record_date)
      ),
    }));
    return { error: null };
  },

  deleteRecord: async (date) => {
    const plan = get().plan;
    if (!plan) return;
    await supabase.from('evolution_records').delete().eq('plan_id', plan.id).eq('record_date', date);
    set((s) => ({ records: s.records.filter((r) => r.record_date !== date) }));
  },

  resetPlan: async () => {
    const plan = get().plan;
    if (!plan) return;
    await supabase.from('evolution_plans').update({ is_active: false }).eq('id', plan.id);
    set({ plan: null, records: [] });
  },
}));
