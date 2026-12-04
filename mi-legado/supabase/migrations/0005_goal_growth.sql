-- ============================================================
-- MI LEGADO — 0005_goal_growth.sql
-- Traza tu Meta: con meta en porcentaje se elige cómo crece.
--   blocks   = la base sube cada vez que lo ganado completa un bloque ($100)
--   compound = interés compuesto diario: cada día el % sobre todo el saldo
-- Se puede correr más de una vez.
-- ============================================================
alter table public.evolution_goals add column if not exists growth text not null default 'blocks';
alter table public.evolution_goals drop constraint if exists evolution_goals_growth_check;
alter table public.evolution_goals add constraint evolution_goals_growth_check check (growth in ('blocks', 'compound'));
