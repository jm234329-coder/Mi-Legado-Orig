-- ============================================================
-- MI LEGADO — 0003_evolution_goals.sql
-- "Traza tu Meta": una meta de crecimiento por plan.
-- El capital inicial no se guarda aquí: siempre es el del plan.
-- Cómo correrlo: Supabase → SQL Editor → New query → pegar → Run.
-- ============================================================

create table if not exists public.evolution_goals (
  id               uuid primary key default gen_random_uuid(),
  plan_id          uuid not null unique references public.evolution_plans(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  daily_pct        numeric not null check (daily_pct > 0 and daily_pct <= 100),
  block_size       numeric not null default 100 check (block_size > 0),
  start_date       date not null,
  end_date         date not null,
  count_start_day  boolean not null default false,
  skip_weekends    boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (end_date > start_date)
);

drop trigger if exists evolution_goals_set_updated_at on public.evolution_goals;
create trigger evolution_goals_set_updated_at
  before update on public.evolution_goals
  for each row
  execute function public.set_updated_at();

alter table public.evolution_goals enable row level security;

-- Cada usuario solo ve y toca sus metas, y solo sobre planes suyos.
drop policy if exists "evolution_goals_all_own" on public.evolution_goals;
create policy "evolution_goals_all_own"
  on public.evolution_goals for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.evolution_plans p
      where p.id = plan_id and p.user_id = auth.uid()
    )
  );
