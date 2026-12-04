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

/** Una operación: varias por día, cada una con su hora. */
export interface EvolutionOperation {
  id: string;
  plan_id: string;
  op_date: string; // yyyy-MM-dd, el día del plan al que cuenta
  op_time: string; // HH:mm
  amount: number;
  note: string | null;
  created_at: string;
}

/** Resultado de un día: la suma de sus operaciones. Lo calcula la app. */
export interface EvolutionRecord {
  record_date: string;
  amount: number;
  count: number;
}

export interface OperationInput {
  op_date: string;
  op_time: string;
  amount: number;
  note: string | null;
}

export type GoalMode = 'pct' | 'fixed';
export type GoalGrowth = 'blocks' | 'compound';

export interface EvolutionGoal {
  id: string;
  plan_id: string;
  user_id: string;
  goal_mode: GoalMode;
  growth: GoalGrowth;
  daily_pct: number | null;
  daily_amount: number | null;
  block_size: number;
  start_date: string;
  end_date: string;
  count_start_day: boolean;
  skip_weekends: boolean;
  updated_at: string;
}

export type GoalInput = Pick<
  EvolutionGoal,
  'goal_mode' | 'growth' | 'daily_pct' | 'daily_amount' | 'block_size' | 'start_date' | 'end_date' | 'count_start_day' | 'skip_weekends'
>;

type DbError = { code?: string; message?: string } | null;

// Si una migración no se corrió, Supabase responde que falta la tabla o la columna.
const isMissingTable = (error: DbError, table: string) =>
  !!error &&
  (error.code === 'PGRST205' ||
    error.code === '42P01' ||
    (!!error.message?.includes(table) && /does not exist|could not find the table/i.test(error.message)));
const isMissingColumn = (error: DbError) => !!error && (error.code === 'PGRST204' || error.code === '42703');

const OPS_MISSING = 'Falta crear la tabla de operaciones en Supabase (archivo 0004_operations_and_fixed_goal.sql).';

const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));

function toGoal(row: Record<string, unknown>): EvolutionGoal {
  const r = row as unknown as EvolutionGoal;
  return {
    ...r,
    goal_mode: r.goal_mode === 'fixed' ? 'fixed' : 'pct',
    growth: r.growth === 'compound' ? 'compound' : 'blocks',
    daily_pct: numOrNull(r.daily_pct),
    daily_amount: numOrNull(r.daily_amount),
    block_size: Number(r.block_size),
  };
}

function toOp(row: Record<string, unknown>): EvolutionOperation {
  return {
    id: String(row.id),
    plan_id: String(row.plan_id),
    op_date: String(row.op_date),
    op_time: String(row.op_time ?? '12:00').slice(0, 5),
    amount: Number(row.amount),
    note: (row.note as string | null) ?? null,
    created_at: String(row.created_at ?? ''),
  };
}

const byMoment = (a: EvolutionOperation, b: EvolutionOperation) =>
  a.op_date.localeCompare(b.op_date) || a.op_time.localeCompare(b.op_time) || a.created_at.localeCompare(b.created_at);

/** Suma las operaciones de cada día. */
export function dayRecords(ops: EvolutionOperation[]): EvolutionRecord[] {
  const map = new Map<string, EvolutionRecord>();
  for (const op of ops) {
    const row = map.get(op.op_date) ?? { record_date: op.op_date, amount: 0, count: 0 };
    row.amount = Math.round((row.amount + op.amount) * 100) / 100;
    row.count += 1;
    map.set(op.op_date, row);
  }
  return [...map.values()].sort((a, b) => a.record_date.localeCompare(b.record_date));
}

const withOps = (ops: EvolutionOperation[]) => {
  const operations = [...ops].sort(byMoment);
  return { operations, records: dayRecords(operations) };
};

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
  operations: EvolutionOperation[];
  records: EvolutionRecord[];
  opsUnavailable: boolean;
  goal: EvolutionGoal | null;
  goalUnavailable: boolean;
  loading: boolean;
  initialized: boolean;
  error: string | null;

  loadPlan: () => Promise<void>;
  createPlan: (input: NewPlanInput) => Promise<{ error: string | null }>;
  addOperation: (input: OperationInput) => Promise<{ error: string | null }>;
  updateOperation: (id: string, input: OperationInput) => Promise<{ error: string | null }>;
  deleteOperation: (id: string) => Promise<{ error: string | null }>;
  resetPlan: () => Promise<void>;
  saveGoal: (input: GoalInput) => Promise<{ error: string | null }>;
  deleteGoal: () => Promise<{ error: string | null }>;
}

export const useEvolutionPlanStore = create<EvolutionPlanState>()((set, get) => ({
  plan: null,
  operations: [],
  records: [],
  opsUnavailable: false,
  goal: null,
  goalUnavailable: false,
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

    // Si la cuenta cambió mientras cargaba, esta respuesta ya no vale.
    if (useAuthStore.getState().user?.id !== userId) return;

    if (!plan) {
      set({ plan: null, ...withOps([]), goal: null, loading: false, initialized: true });
      return;
    }

    let ops: EvolutionOperation[] = [];
    let opsUnavailable = false;
    const { data: opRows, error: opsError } = await supabase
      .from('evolution_operations')
      .select('*')
      .eq('plan_id', plan.id);

    if (isMissingTable(opsError, 'evolution_operations')) {
      // Sin la migración 0004 se muestran los registros diarios de antes, solo para leer.
      opsUnavailable = true;
      const { data: legacy } = await supabase.from('evolution_records').select('*').eq('plan_id', plan.id);
      ops = (legacy ?? []).map((r) => toOp({ ...r, op_date: r.record_date, op_time: '12:00' }));
    } else {
      ops = (opRows ?? []).map(toOp);
    }

    const { data: goal, error: goalError } = await supabase
      .from('evolution_goals')
      .select('*')
      .eq('plan_id', plan.id)
      .maybeSingle();

    if (useAuthStore.getState().user?.id !== userId) return;

    set({
      plan,
      ...withOps(ops),
      opsUnavailable,
      goal: goal ? toGoal(goal) : null,
      goalUnavailable: isMissingTable(goalError, 'evolution_goals'),
      loading: false,
      initialized: true,
    });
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

    set({ plan: data, ...withOps([]), goal: null, loading: false });
    return { error: null };
  },

  addOperation: async (input) => {
    const plan = get().plan;
    const userId = useAuthStore.getState().user?.id;
    if (!plan || !userId) return { error: 'No hay un plan activo.' };
    if (get().opsUnavailable) return { error: OPS_MISSING };

    const { data, error } = await supabase
      .from('evolution_operations')
      .insert({ ...input, plan_id: plan.id, user_id: userId })
      .select()
      .single();

    if (isMissingTable(error, 'evolution_operations')) { set({ opsUnavailable: true }); return { error: OPS_MISSING }; }
    if (error) return { error: error.message };
    if (get().plan?.id !== plan.id) return { error: null };
    set((s) => withOps([...s.operations, toOp(data)]));
    return { error: null };
  },

  updateOperation: async (id, input) => {
    if (get().opsUnavailable) return { error: OPS_MISSING };
    const { data, error } = await supabase.from('evolution_operations').update(input).eq('id', id).select().single();
    if (error) return { error: error.message };
    set((s) => withOps(s.operations.map((o) => (o.id === id ? toOp(data) : o))));
    return { error: null };
  },

  deleteOperation: async (id) => {
    if (get().opsUnavailable) return { error: OPS_MISSING };
    const { error } = await supabase.from('evolution_operations').delete().eq('id', id);
    if (error) return { error: error.message };
    set((s) => withOps(s.operations.filter((o) => o.id !== id)));
    return { error: null };
  },

  resetPlan: async () => {
    const plan = get().plan;
    if (!plan) return;
    await supabase.from('evolution_plans').update({ is_active: false }).eq('id', plan.id);
    set({ plan: null, ...withOps([]), goal: null });
  },

  saveGoal: async (input) => {
    const plan = get().plan;
    const userId = useAuthStore.getState().user?.id;
    if (!plan || !userId) return { error: 'No hay un plan activo.' };

    const upsert = (row: Partial<GoalInput>) =>
      supabase
        .from('evolution_goals')
        .upsert({ ...row, plan_id: plan.id, user_id: userId }, { onConflict: 'plan_id' })
        .select()
        .single();

    // Si faltan migraciones (0004 o 0005) se reintenta sin las columnas nuevas,
    // siempre que la meta no las necesite.
    const row: Partial<GoalInput> = { ...input };
    let { data, error } = await upsert(row);
    if (isMissingColumn(error) && input.growth === 'blocks') {
      delete row.growth;
      ({ data, error } = await upsert(row));
    }
    if (isMissingColumn(error) && input.growth === 'blocks' && input.goal_mode === 'pct') {
      delete row.goal_mode;
      delete row.daily_amount;
      ({ data, error } = await upsert(row));
    }
    if (isMissingColumn(error)) {
      return { error: 'Para guardar esta meta falta actualizar la tabla de metas en Supabase (archivo 0005_goal_growth.sql).' };
    }

    if (isMissingTable(error, 'evolution_goals')) {
      set({ goalUnavailable: true });
      return { error: 'Falta crear la tabla de metas en Supabase (archivo 0003_evolution_goals.sql).' };
    }
    if (error) return { error: error.message };
    set({ goal: toGoal(data), goalUnavailable: false });
    return { error: null };
  },

  deleteGoal: async () => {
    const goal = get().goal;
    if (!goal) return { error: null };
    const { error } = await supabase.from('evolution_goals').delete().eq('id', goal.id);
    if (error) return { error: error.message };
    set({ goal: null });
    return { error: null };
  },
}));
