-- ============================================================
-- MI LEGADO — 0004_operations_and_fixed_goal.sql
-- 1) Traza tu Meta acepta una meta diaria en monto fijo ($6 al día)
--    además del porcentaje.
-- 2) Historial de operaciones: varias por día, con fecha y hora.
--    El resultado de cada día es la suma de sus operaciones.
-- Se puede correr más de una vez sin duplicar nada.
-- ============================================================

-- ── META: porcentaje o monto fijo ───────────────────────────
alter table public.evolution_goals add column if not exists goal_mode text not null default 'pct';
alter table public.evolution_goals add column if not exists daily_amount numeric;
alter table public.evolution_goals alter column daily_pct drop not null;

alter table public.evolution_goals drop constraint if exists evolution_goals_mode_check;
alter table public.evolution_goals add constraint evolution_goals_mode_check check (
  (goal_mode = 'pct' and daily_pct is not null)
  or (goal_mode = 'fixed' and daily_amount is not null and daily_amount > 0)
);

-- ── OPERACIONES ─────────────────────────────────────────────
create table if not exists public.evolution_operations (
  id         uuid primary key default gen_random_uuid(),
  plan_id    uuid not null references public.evolution_plans(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  op_date    date not null,
  op_time    time not null default '12:00',
  amount     numeric not null check (amount <> 0),
  note       text check (note is null or char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists evolution_operations_set_updated_at on public.evolution_operations;
create trigger evolution_operations_set_updated_at
  before update on public.evolution_operations
  for each row execute function public.set_updated_at();

alter table public.evolution_operations enable row level security;

drop policy if exists "evolution_operations_all_own" on public.evolution_operations;
create policy "evolution_operations_all_own"
  on public.evolution_operations for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.evolution_plans p where p.id = plan_id and p.user_id = auth.uid())
  );

create index if not exists evolution_operations_plan_date_idx on public.evolution_operations(plan_id, op_date);

-- Los registros diarios que ya existían pasan a ser una operación cada uno.
-- Solo para planes que todavía no tienen operaciones.
insert into public.evolution_operations (plan_id, user_id, op_date, op_time, amount, note, created_at)
select r.plan_id, r.user_id, r.record_date, '12:00', r.amount, r.note, r.created_at
from public.evolution_records r
where r.amount <> 0
  and not exists (select 1 from public.evolution_operations o where o.plan_id = r.plan_id);
