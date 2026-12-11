-- Coraline v2.1 — limpieza de perfiles de prueba. EJECUTAR A MANO y revisar el resultado del SELECT antes del DELETE.
-- Un perfil "de prueba" = sin ningún puntaje, sin aportes al Árbol y que no es especial (is_special).
-- Aviso: en el juego, un perfil solo se crea en la nube al subir su primer puntaje; para probar sin ensuciar la base, abre el juego con ?dev=1.

select p.id, p.nickname
from public.profiles p
where coalesce(p.is_special,false) = false
  and not exists (select 1 from public.scores s where s.profile_id = p.id)
  and not exists (select 1 from public.tree_contributions t where t.profile_id = p.id)
order by p.nickname;

-- Si la lista es correcta, descomenta para borrarlos:
-- delete from public.profiles p
-- where coalesce(p.is_special,false) = false
--   and not exists (select 1 from public.scores s where s.profile_id = p.id)
--   and not exists (select 1 from public.tree_contributions t where t.profile_id = p.id);

-- Opcional: borrar también perfiles con puntajes muy bajos hechos solo por pruebas (ajusta el umbral a tu gusto):
-- select p.id, p.nickname, count(s.*) partidas, max(s.score) mejor from public.profiles p join public.scores s on s.profile_id=p.id
-- group by p.id, p.nickname having max(s.score) < 50 order by partidas;
