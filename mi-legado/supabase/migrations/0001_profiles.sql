-- ============================================================
-- MI LEGADO — 0001_profiles.sql
-- Tabla de perfiles de usuario + trigger de creación automática
-- + políticas de Row Level Security.
--
-- Cómo correr esto: pegá todo el archivo en Supabase Dashboard
-- → SQL Editor → New query → Run. También podés correrlo desde
-- pgAdmin4 conectado a la base del proyecto.
-- ============================================================

-- ── TABLA ────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  name        text not null default 'Guerrero',
  avatar_url  text,
  rank        text not null default 'Centinela III',
  xp          integer not null default 0,
  level       integer not null default 1,
  streak      integer not null default 0,
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── updated_at automático ───────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ── Evitar que un usuario se auto-ascienda a admin ──────────
-- Si alguien manda un update con role distinto al que ya tenía,
-- se lo revierte en silencio. Cambiar el rol de alguien a admin
-- se hace a mano desde el SQL Editor de Supabase (con la
-- service_role, que ignora RLS), nunca desde el cliente.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role then
    new.role = old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_role_escalation();

-- ── Crear el perfil automáticamente al registrarse ──────────
-- Se ejecuta como el dueño de la función (security definer), por
-- eso puede insertar en public.profiles aunque el usuario nuevo
-- todavía no tenga sesión ni permisos de RLS.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', 'Guerrero')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ── ROW LEVEL SECURITY ───────────────────────────────────────
alter table public.profiles enable row level security;

-- Cada usuario solo puede ver su propia fila.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

-- Cada usuario solo puede actualizar su propia fila. El trigger
-- de arriba evita que se cambie el rol a sí mismo aunque lo mande.
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- No se permite insert/delete desde el cliente: la fila se crea
-- sola vía el trigger de arriba, y se borra en cascada si se
-- borra el usuario de auth.users.
