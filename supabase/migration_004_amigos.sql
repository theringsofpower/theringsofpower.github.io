-- La Forja de los Anillos · Amigos: ver el perfil público de otro jugador por su nickname.
-- Ejecutar una vez en Supabase > SQL Editor. No cambia ni borra ningún dato: solo crea una función de lectura.
-- Devuelve únicamente lo que se ve en el perfil (nunca el correo, los puntos, los códigos regalo ni el id de la cuenta).
create or replace function public.public_profiles(p_nicks text[])
returns table (nickname text, wins integer, losses integer, cards integer, deck_name text, deck_faction text, marks text[])
language sql
stable
security definer
set search_path = ''
as $$
  select pf.nickname, pg.wins, pg.losses,
    (select count(*)::integer from public.player_cards c where c.user_id = pf.user_id and c.quantity > 0),
    d.deck_name, d.faction,
    array(select k from unnest(pg.redeemed_codes) as k where k ~ '^x:(tit|fav|her|expR|gestas|senda[0-9]{1,2})=' and length(k) < 400)
  from public.player_profiles pf
  join public.player_progress pg on pg.user_id = pf.user_id
  left join public.player_decks d on d.user_id = pf.user_id and d.id::text = pg.selected_deck
  where auth.uid() is not null
    and lower(pf.nickname) in (select lower(trim(n)) from unnest(p_nicks[1:50]) as n);
$$;
revoke all on function public.public_profiles(text[]) from public, anon;
grant execute on function public.public_profiles(text[]) to authenticated;
