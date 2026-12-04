-- ============================================================
-- MI LEGADO — 0002_evolution_plans.sql
-- "Traza tu Meta": plan de trading por tramos de $100 + registro
-- diario real del usuario. Mismo patrón de RLS que profiles.
-- ============================================================

-- ── PLANES ───────────────────────────────────────────────────
create table if not exists public.evolution_plans (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  name             text,
  initial_capital  numeric not null check (initial_capital > 0),
  daily_pct        numeric not null check (daily_pct > 0),
  start_date       date not null,
  end_date         date not null check (end_date >= start_date),
  target_capital   numeric,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

drop trigger if exists evolution_plans_set_updated_at on public.evolution_plans;
create trigger evolution_plans_set_updated_at
  before update on public.evolution_plans
  for each row
  execute function public.set_updated_at();

alter table public.evolution_plans enable row level security;

drop policy if exists "evolution_plans_all_own" on public.evolution_plans;
create policy "evolution_plans_all_own"
  on public.evolution_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── REGISTROS DIARIOS REALES ────────────────────────────────
create table if not exists public.evolution_records (
  id           uuid primary key default gen_random_uuid(),
  plan_id      uuid not null references public.evolution_plans(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  record_date  date not null,
  amount       numeric not null,
  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (plan_id, record_date)
);

drop trigger if exists evolution_records_set_updated_at on public.evolution_records;
create trigger evolution_records_set_updated_at
  before update on public.evolution_records
  for each row
  execute function public.set_updated_at();

alter table public.evolution_records enable row level security;

drop policy if exists "evolution_records_all_own" on public.evolution_records;
create policy "evolution_records_all_own"
  on public.evolution_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists evolution_records_plan_id_idx on public.evolution_records(plan_id);
