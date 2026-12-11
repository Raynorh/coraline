-- Coraline v2.0.0 — Árbol del Mundo (aporte compartido entre todos los jugadores)
-- Ejecutar UNA vez en Supabase > SQL Editor del proyecto "coraline".
-- Nota: el juego usa la clave anon (pública), así que un jugador malicioso podría
-- llamar a la función directamente. Por eso hay un tope por llamada. Para algo más
-- serio habría que mover esto a una Edge Function con validación.

create table if not exists public.world_tree (
  id    int primary key,
  total bigint not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.world_tree(id,total) values (1,0) on conflict (id) do nothing;

create table if not exists public.tree_contributions (
  id bigserial primary key,
  profile_id uuid not null,
  nickname text,
  amount int not null check (amount > 0),
  created_at timestamptz not null default now()
);

alter table public.world_tree enable row level security;
alter table public.tree_contributions enable row level security;

drop policy if exists "world_tree lectura" on public.world_tree;
create policy "world_tree lectura" on public.world_tree for select using (true);
-- Sin políticas de insert/update: solo se escribe a través de la función.

create or replace function public.tree_contribute(p_profile uuid, p_name text, p_amount int)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_amt int := least(greatest(coalesce(p_amount,0),0), 500);  -- tope por llamada
  v_total bigint;
begin
  if v_amt <= 0 then
    select total into v_total from public.world_tree where id = 1;
    return coalesce(v_total,0);
  end if;
  update public.world_tree set total = total + v_amt, updated_at = now()
    where id = 1 returning total into v_total;
  insert into public.tree_contributions(profile_id, nickname, amount)
    values (p_profile, left(coalesce(p_name,'Jugador'),18), v_amt);
  return v_total;
end;
$$;

grant execute on function public.tree_contribute(uuid, text, int) to anon, authenticated;

-- ===== v2.1: jugadores activos (para escalar el tamaño de la barra) =====
create or replace view public.tree_active as
  select count(distinct profile_id)::int as n from public.tree_contributions
  where created_at > now() - interval '7 days';
grant select on public.tree_active to anon, authenticated;
