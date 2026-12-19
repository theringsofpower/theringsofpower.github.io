-- The Rings of Power CCG — Supabase starter schema
-- Run once in Supabase Dashboard > SQL Editor.
-- All player-owned tables use RLS. Never put a Supabase secret/service-role key in the browser.

create extension if not exists pgcrypto;

-- Public game profile. Email and password remain in Supabase Auth, not here.
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nickname_length check (char_length(nickname) between 3 and 20),
  constraint nickname_chars check (nickname ~ '^[A-Za-z0-9_ -]+$')
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists player_profiles_updated_at on public.player_profiles;
create trigger player_profiles_updated_at
before update on public.player_profiles
for each row execute function public.set_updated_at();

-- Create the profile automatically when Supabase Auth creates an account.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_nickname text;
begin
  chosen_nickname := trim(coalesce(new.raw_user_meta_data ->> 'nickname', ''));

  if char_length(chosen_nickname) < 3 or char_length(chosen_nickname) > 20
     or chosen_nickname !~ '^[A-Za-z0-9_ -]+$' then
    raise exception 'Nickname must be 3-20 characters and use letters, numbers, spaces, _ or -';
  end if;

  insert into public.player_profiles (user_id, nickname)
  values (new.id, chosen_nickname);

  insert into public.player_progress (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Progress, collection and decks are separate so they can grow independently.
create table if not exists public.player_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  level integer not null default 1 check (level >= 1),
  experience bigint not null default 0 check (experience >= 0),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  updated_at timestamptz not null default now()
);

drop trigger if exists player_progress_updated_at on public.player_progress;
create trigger player_progress_updated_at
before update on public.player_progress
for each row execute function public.set_updated_at();

create table if not exists public.player_cards (
  user_id uuid not null references auth.users(id) on delete cascade,
  card_code text not null,
  quantity integer not null default 1 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, card_code)
);

drop trigger if exists player_cards_updated_at on public.player_cards;
create trigger player_cards_updated_at
before update on public.player_cards
for each row execute function public.set_updated_at();

create table if not exists public.player_decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_name text not null,
  faction text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deck_name_length check (char_length(deck_name) between 1 and 40),
  unique (id, user_id)
);

drop trigger if exists player_decks_updated_at on public.player_decks;
create trigger player_decks_updated_at
before update on public.player_decks
for each row execute function public.set_updated_at();

create table if not exists public.player_deck_cards (
  deck_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  card_code text not null,
  quantity integer not null default 1 check (quantity between 1 and 99),
  primary key (deck_id, card_code),
  constraint deck_card_owner_fk
    foreign key (deck_id, user_id)
    references public.player_decks(id, user_id)
    on delete cascade
);

-- RLS: enable and explicitly grant only what the signed-in game client needs.
alter table public.player_profiles enable row level security;
alter table public.player_progress enable row level security;
alter table public.player_cards enable row level security;
alter table public.player_decks enable row level security;
alter table public.player_deck_cards enable row level security;

revoke all on public.player_profiles, public.player_progress,
  public.player_cards, public.player_decks, public.player_deck_cards
from anon, authenticated;

grant select, update on public.player_profiles to authenticated;
grant select, update on public.player_progress to authenticated;
grant select, insert, update, delete on public.player_cards to authenticated;
grant select, insert, update, delete on public.player_decks to authenticated;
grant select, insert, update, delete on public.player_deck_cards to authenticated;

drop policy if exists "profile_select_own" on public.player_profiles;
create policy "profile_select_own" on public.player_profiles
for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "profile_update_own" on public.player_profiles;
create policy "profile_update_own" on public.player_profiles
for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "progress_select_own" on public.player_progress;
create policy "progress_select_own" on public.player_progress
for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "progress_update_own" on public.player_progress;
create policy "progress_update_own" on public.player_progress
for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "cards_select_own" on public.player_cards;
create policy "cards_select_own" on public.player_cards
for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "cards_insert_own" on public.player_cards;
create policy "cards_insert_own" on public.player_cards
for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "cards_update_own" on public.player_cards;
create policy "cards_update_own" on public.player_cards
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
drop policy if exists "cards_delete_own" on public.player_cards;
create policy "cards_delete_own" on public.player_cards
for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "decks_select_own" on public.player_decks;
create policy "decks_select_own" on public.player_decks
for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "decks_insert_own" on public.player_decks;
create policy "decks_insert_own" on public.player_decks
for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "decks_update_own" on public.player_decks;
create policy "decks_update_own" on public.player_decks
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
drop policy if exists "decks_delete_own" on public.player_decks;
create policy "decks_delete_own" on public.player_decks
for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "deck_cards_select_own" on public.player_deck_cards;
create policy "deck_cards_select_own" on public.player_deck_cards
for select to authenticated using (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.player_decks d
    where d.id = deck_id and d.user_id = (select auth.uid())
  )
);
drop policy if exists "deck_cards_insert_own" on public.player_deck_cards;
create policy "deck_cards_insert_own" on public.player_deck_cards
for insert to authenticated with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.player_decks d
    where d.id = deck_id and d.user_id = (select auth.uid())
  )
);
drop policy if exists "deck_cards_update_own" on public.player_deck_cards;
create policy "deck_cards_update_own" on public.player_deck_cards
for update to authenticated using (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.player_decks d
    where d.id = deck_id and d.user_id = (select auth.uid())
  )
) with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.player_decks d
    where d.id = deck_id and d.user_id = (select auth.uid())
  )
);
drop policy if exists "deck_cards_delete_own" on public.player_deck_cards;
create policy "deck_cards_delete_own" on public.player_deck_cards
for delete to authenticated using (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.player_decks d
    where d.id = deck_id and d.user_id = (select auth.uid())
  )
);

-- Create profile/progress rows after the tables and policies exist.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

-- Future phase: private match rooms are intentionally NOT created/enabled yet.
-- Add them in Phase 2 with room-code expiry, membership checks and server-validated turns.
