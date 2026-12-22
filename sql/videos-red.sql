-- ============================================================
-- VIDEOS DE LA RED (proyecto integrador)
-- Los compañeros del centro y de la zona envían el título, la descripción y el
-- enlace de YouTube de su video paso a paso. NADA se publica hasta que el equipo
-- (master_admin o sub_admin) lo aprueba en el panel, igual que las fotos y reseñas.
--
-- Ejecútalo UNA vez en Supabase → SQL Editor, DESPUÉS de sql/supabase-setup.sql.
-- Es seguro correrlo dos veces. No borra nada de lo que ya tienes.
-- ============================================================

-- 1) Tabla -----------------------------------------------------------------------
create table if not exists public.videos (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid references public.perfiles(id) on delete cascade default auth.uid(),
  nombre      text not null check (char_length(nombre) between 2 and 40),
  titulo      text not null check (char_length(titulo) between 3 and 80),
  descripcion text check (char_length(descripcion) <= 400),
  tipo        text not null default 'Tutorial' check (tipo in ('Experiencia','Testimonio','Tutorial')),
  centro      text check (char_length(centro) <= 60),
  video_id    text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),   -- solo el código del video de YouTube
  aprobada    boolean not null default false,
  creada      timestamptz not null default now()
);

-- El servidor pone el nombre y el usuario, y obliga a que nazca SIN aprobar
drop trigger if exists poner_nombre_videos on public.videos;
create trigger poner_nombre_videos before insert on public.videos
  for each row execute function public.poner_nombre();

-- 2) Seguridad (RLS) ---------------------------------------------------------------
alter table public.videos enable row level security;
revoke all on public.videos from anon, authenticated;
grant select on public.videos to anon;
grant select, insert, delete on public.videos to authenticated;
grant update (aprobada) on public.videos to authenticated;   -- solo se puede cambiar «aprobada»

drop policy if exists "v anon ve aprobadas" on public.videos;
create policy "v anon ve aprobadas" on public.videos
  for select to anon using (aprobada = true);
drop policy if exists "v usuario ve" on public.videos;
create policy "v usuario ve" on public.videos
  for select to authenticated using (aprobada or usuario_id = auth.uid() or public.es_staff());
drop policy if exists "v usuario envia" on public.videos;
create policy "v usuario envia" on public.videos
  for insert to authenticated with check (aprobada = false);
drop policy if exists "v equipo edita" on public.videos;
create policy "v equipo edita" on public.videos
  for update to authenticated using (public.es_staff()) with check (public.es_admin() or aprobada);  -- el sub_admin solo puede APROBAR
drop policy if exists "v equipo borra" on public.videos;
create policy "v equipo borra" on public.videos
  for delete to authenticated using (public.es_admin());  -- solo el administrador máster borra

-- 3) Actividad (la ve el administrador máster en la pestaña «Actividad») ------------
create or replace function public.t_act_video() returns trigger
language plpgsql security definer set search_path = public as $$
declare quien text;
begin
  if tg_op = 'INSERT' then
    perform log_act(new.usuario_id, 'video', 'Envió el video «' || new.titulo || '»');
  elsif tg_op = 'UPDATE' and new.aprobada is distinct from old.aprobada then
    select usuario into quien from perfiles where id = new.usuario_id;
    perform log_act(auth.uid(), 'moderacion', case when new.aprobada then 'Aprobó' else 'Ocultó' end || ' el video «' || new.titulo || '» de @' || coalesce(quien, '?'));
  elsif tg_op = 'DELETE' then
    select usuario into quien from perfiles where id = old.usuario_id;
    perform log_act(auth.uid(), 'moderacion', 'Eliminó el video «' || old.titulo || '» de @' || coalesce(quien, '?'));
    return old;
  end if;
  return new;
end $$;
drop trigger if exists act_video on public.videos;
create trigger act_video after insert or update or delete on public.videos
  for each row execute function public.t_act_video();

-- 4) Resumen (agrega los videos al conteo del panel; lo demás queda igual) ------------
create or replace function public.resumen()
returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'ingresos', (select count(*) from visitas),
    'personas', (select count(distinct visitante) from visitas),
    'cuentas',  (select count(*) from perfiles),
    'resenas',  (select count(*) from resenas where aprobada),
    'fotos',    (select count(*) from fotos where aprobada),
    'videos',   (select count(*) from videos where aprobada),
    'promedio', (select coalesce(round(avg(estrellas)::numeric, 1), 0) from resenas where aprobada),
    'pendientes_resenas', (select count(*) from resenas where not aprobada),
    'pendientes_fotos',   (select count(*) from fotos where not aprobada),
    'pendientes_videos',  (select count(*) from videos where not aprobada),
    'metas', (select coalesce(json_object_agg(clave, valor), '{}'::json) from ajustes)
  );
$$;
revoke all on function public.resumen() from public;
grant execute on function public.resumen() to anon, authenticated;

-- 5) Comprobación: debe decir «videos listo» ---------------------------------------------
select case when to_regclass('public.videos') is not null then 'videos listo' else 'FALTA la tabla videos' end as resultado,
       (select count(*) from pg_policies where tablename = 'videos') || ' políticas de seguridad' as politicas;
