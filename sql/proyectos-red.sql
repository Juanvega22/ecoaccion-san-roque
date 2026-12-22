-- ============================================================
-- PROYECTOS DE LA RED (proyecto integrador)
-- Aquí el administrador publica, desde su panel, los videos (enlace de YouTube) y las
-- imágenes de los proyectos de los compañeros del centro y de la zona.
-- Solo el equipo (master_admin y sub_admin) puede publicar; los vecinos solo ven lo publicado.
--
-- Ejecútalo UNA vez en Supabase → SQL Editor, DESPUÉS de sql/supabase-setup.sql.
-- Es seguro correrlo dos veces. No borra nada de lo que ya tienes.
-- ============================================================

-- 0) Limpieza de una prueba anterior (si nunca la corriste, no pasa nada) -----------------
drop table if exists public.videos cascade;
drop function if exists public.t_act_video() cascade;

-- 1) Tabla -------------------------------------------------------------------------------
create table if not exists public.proyectos (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null check (char_length(titulo) between 3 and 80),
  descripcion text check (char_length(descripcion) <= 600),
  tipo        text not null default 'Tutorial' check (tipo in ('Experiencia','Testimonio','Tutorial')),
  autor       text check (char_length(autor) <= 60),     -- compañero o grupo que lo hizo
  centro      text check (char_length(centro) <= 60),    -- centro o zona
  video_id    text check (video_id ~ '^[A-Za-z0-9_-]{11}$'),                 -- código del video de YouTube
  imagen      text check (imagen ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$'),       -- archivo en el almacén «fotos»
  publicada   boolean not null default true,
  creada      timestamptz not null default now(),
  check (video_id is not null or imagen is not null)      -- debe tener video, imagen o las dos
);

-- 2) Seguridad (RLS) ----------------------------------------------------------------------
alter table public.proyectos enable row level security;
revoke all on public.proyectos from anon, authenticated;
grant select on public.proyectos to anon;
grant select, insert, update, delete on public.proyectos to authenticated;

drop policy if exists "p anon ve publicados" on public.proyectos;
create policy "p anon ve publicados" on public.proyectos
  for select to anon using (publicada = true);
drop policy if exists "p usuario ve" on public.proyectos;
create policy "p usuario ve" on public.proyectos
  for select to authenticated using (publicada or public.es_staff());
drop policy if exists "p equipo publica" on public.proyectos;
create policy "p equipo publica" on public.proyectos
  for insert to authenticated with check (public.es_staff());
drop policy if exists "p equipo edita" on public.proyectos;
create policy "p equipo edita" on public.proyectos
  for update to authenticated using (public.es_staff()) with check (public.es_staff());
drop policy if exists "p master borra" on public.proyectos;
create policy "p master borra" on public.proyectos
  for delete to authenticated using (public.es_admin());   -- solo el administrador máster borra

-- 3) Actividad (la ve el administrador máster en la pestaña «Actividad») ---------------------
create or replace function public.t_act_proyecto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform log_act(auth.uid(), 'moderacion', 'Publicó el proyecto «' || new.titulo || '»');
  elsif tg_op = 'UPDATE' and new.publicada is distinct from old.publicada then
    perform log_act(auth.uid(), 'moderacion', case when new.publicada then 'Volvió a mostrar' else 'Ocultó' end || ' el proyecto «' || new.titulo || '»');
  elsif tg_op = 'DELETE' then
    perform log_act(auth.uid(), 'moderacion', 'Eliminó el proyecto «' || old.titulo || '»');
    return old;
  end if;
  return new;
end $$;
drop trigger if exists act_proyecto on public.proyectos;
create trigger act_proyecto after insert or update or delete on public.proyectos
  for each row execute function public.t_act_proyecto();

-- 4) Resumen del panel (queda igual que en supabase-setup.sql) -------------------------------
create or replace function public.resumen()
returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'ingresos', (select count(*) from visitas),
    'personas', (select count(distinct visitante) from visitas),
    'cuentas',  (select count(*) from perfiles),
    'resenas',  (select count(*) from resenas where aprobada),
    'fotos',    (select count(*) from fotos where aprobada),
    'promedio', (select coalesce(round(avg(estrellas)::numeric, 1), 0) from resenas where aprobada),
    'pendientes_resenas', (select count(*) from resenas where not aprobada),
    'pendientes_fotos',   (select count(*) from fotos where not aprobada),
    'metas', (select coalesce(json_object_agg(clave, valor), '{}'::json) from ajustes)
  );
$$;
revoke all on function public.resumen() from public;
grant execute on function public.resumen() to anon, authenticated;

-- 5) Comprobación: debe decir «proyectos listo» -----------------------------------------------
select case when to_regclass('public.proyectos') is not null then 'proyectos listo' else 'FALTA la tabla proyectos' end as resultado,
       (select count(*) from pg_policies where tablename = 'proyectos') || ' políticas de seguridad' as politicas;
