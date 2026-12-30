-- La Forja de los Anillos · Solicitudes de amistad (aceptar o rechazar).
-- Ejecutar una vez en Supabase > SQL Editor > New query > Run. No cambia ni borra nada de lo que ya hay.
create table if not exists public.friendships (
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (from_user, to_user),
  check (from_user <> to_user)
);
create unique index if not exists friendships_pareja on public.friendships (least(from_user, to_user), greatest(from_user, to_user));
create index if not exists friendships_to on public.friendships (to_user);
alter table public.friendships enable row level security;          -- sin políticas: solo se llega por las funciones de abajo
revoke all on public.friendships from public, anon, authenticated;

-- Mis amigos y solicitudes. estado: 'amigo', 'recibida' o 'enviada'
create or replace function public.friend_list()
returns table (nickname text, estado text)
language sql stable security definer set search_path = '' as $$
  select pf.nickname::text, case when f.accepted then 'amigo' when f.to_user = auth.uid() then 'recibida' else 'enviada' end
  from public.friendships f
  join public.player_profiles pf on pf.user_id = case when f.from_user = auth.uid() then f.to_user else f.from_user end
  where auth.uid() in (f.from_user, f.to_user)
  order by f.created_at;
$$;

-- Pedir amistad. Si esa persona ya me la había pedido, quedamos como amigos al momento
create or replace function public.friend_request(p_nick text)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare yo uuid := auth.uid(); el uuid; f public.friendships%rowtype;
begin
  if yo is null then return 'sesion'; end if;
  select user_id into el from public.player_profiles where lower(nickname) = lower(trim(p_nick)) limit 1;
  if el is null then return 'no_existe'; end if;
  if el = yo then return 'tu'; end if;
  select * into f from public.friendships where least(from_user, to_user) = least(yo, el) and greatest(from_user, to_user) = greatest(yo, el);
  if found then
    if f.accepted then return 'amigo'; end if;
    if f.from_user = yo then return 'enviada'; end if;
    update public.friendships set accepted = true where from_user = el and to_user = yo; return 'amigo';
  end if;
  if (select count(*) from public.friendships where yo in (from_user, to_user)) >= 100 then return 'llena'; end if;
  if (select count(*) from public.friendships where to_user = el and not accepted) >= 100 then return 'llena'; end if;
  insert into public.friendships (from_user, to_user) values (yo, el) on conflict do nothing;
  return 'enviada';
end $$;

-- Responder a una solicitud recibida (true = aceptar, false = rechazar)
create or replace function public.friend_answer(p_nick text, p_ok boolean)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare yo uuid := auth.uid(); el uuid;
begin
  select user_id into el from public.player_profiles where lower(nickname) = lower(trim(p_nick)) limit 1;
  if yo is null or el is null then return 'no_existe'; end if;
  if p_ok then update public.friendships set accepted = true where from_user = el and to_user = yo; return 'amigo'; end if;
  delete from public.friendships where from_user = el and to_user = yo and not accepted; return 'rechazada';
end $$;

-- Quitar a un amigo o retirar una solicitud enviada
create or replace function public.friend_remove(p_nick text)
returns void
language sql volatile security definer set search_path = '' as $$
  delete from public.friendships f using public.player_profiles pf
  where lower(pf.nickname) = lower(trim(p_nick)) and auth.uid() is not null
    and ((f.from_user = auth.uid() and f.to_user = pf.user_id) or (f.to_user = auth.uid() and f.from_user = pf.user_id and f.accepted));
$$;

revoke all on function public.friend_list(), public.friend_request(text), public.friend_answer(text, boolean), public.friend_remove(text) from public, anon;
grant execute on function public.friend_list(), public.friend_request(text), public.friend_answer(text, boolean), public.friend_remove(text) to authenticated;
notify pgrst, 'reload schema';
