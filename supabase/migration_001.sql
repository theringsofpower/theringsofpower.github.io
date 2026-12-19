-- The Rings of Power CCG — migración 001
-- Ejecutar UNA vez en Supabase Dashboard > SQL Editor, DESPUÉS de schema.sql.
-- Es idempotente: se puede ejecutar más de una vez sin romper nada.

-- 1) Columnas que el juego necesita y el esquema inicial no tenía
alter table public.player_progress
  add column if not exists points integer not null default 2200 check (points >= 0),
  add column if not exists selected_deck text not null default 'elfos' check (char_length(selected_deck) <= 64);

-- 2) Cuentas creadas antes de ejecutar schema.sql: crear su fila de progreso
insert into public.player_progress (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

-- 3) El cliente solo puede modificar estas columnas del progreso (no level/experience, que el juego aún no usa)
revoke update on public.player_progress from authenticated;
grant update (points, selected_deck, wins, losses) on public.player_progress to authenticated;

-- 4) Nickname único sin distinguir mayúsculas ("Pedro" y "pedro" no pueden coexistir)
--    Si falla por nicknames repetidos ya existentes, renómbralos y repite.
create unique index if not exists player_profiles_nickname_lower_idx
  on public.player_profiles (lower(nickname));
