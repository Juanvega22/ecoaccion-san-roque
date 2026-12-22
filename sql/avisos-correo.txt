-- ============================================================
-- AVISOS Y INFORMES POR CORREO (opcional) · llegan al Gmail de Cartonet
--   · Aviso inmediato: foto o reseña nueva por aprobar, y cambios de rol del equipo.
--   · Resumen diario y informe semanal con gráficas (los arma Google Apps Script).
-- Ejecútalo DESPUÉS de sql/supabase-setup.sql. Pasos en GUIA-CORREO.md.
-- Es seguro correrlo más de una vez. No cambia nada visible en la página.
-- ============================================================

create extension if not exists pg_net with schema extensions;

-- Tabla privada de claves (la misma de los avisos por Telegram). NADIE desde la página puede leerla.
create table if not exists public.secretos (clave text primary key, valor text not null);
alter table public.secretos enable row level security;
revoke all on public.secretos from anon, authenticated;

-- Clave secreta compartida entre Supabase y Google (se crea sola la primera vez)
insert into public.secretos (clave, valor)
values ('correo_token', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (clave) do nothing;

-- 1) AVISO INMEDIATO ---------------------------------------------------------------------
create or replace function public._enviar_correo(p_tipo text, p_titulo text, p_detalle text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare u text; t text;
begin
  select valor into u from secretos where clave = 'correo_url';
  select valor into t from secretos where clave = 'correo_token';
  if u is null or t is null then return; end if;     -- si aún no lo configuras, no hace nada
  begin
    perform net.http_post(
      url := u,
      body := jsonb_build_object('token', t, 'tipo', p_tipo, 'titulo', p_titulo, 'detalle', left(coalesce(p_detalle, ''), 500)),
      headers := '{"Content-Type": "application/json"}'::jsonb);
  exception when others then
    null;   -- si el correo falla, la foto, la reseña o el registro igual se guardan
  end;
end $$;
revoke all on function public._enviar_correo(text, text, text) from public, anon, authenticated;

create or replace function public.avisar_correo()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if tg_table_name = 'fotos' then
    perform public._enviar_correo('foto', 'Nueva foto por aprobar', '«' || new.titulo || '» de ' || new.nombre);
  elsif tg_table_name = 'resenas' then
    perform public._enviar_correo('resena', 'Nueva reseña por aprobar', new.nombre || ' · ' || new.estrellas || ' de 5 estrellas: ' || left(new.comentario, 200));
  end if;
  return new;
end $$;
revoke all on function public.avisar_correo() from public, anon, authenticated;

drop trigger if exists avisar_correo_foto on public.fotos;
create trigger avisar_correo_foto after insert on public.fotos
  for each row execute function public.avisar_correo();
drop trigger if exists avisar_correo_resena on public.resenas;
create trigger avisar_correo_resena after insert on public.resenas
  for each row execute function public.avisar_correo();

create or replace function public.avisar_correo_rol()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if new.rol is distinct from old.rol then
    perform public._enviar_correo('rol', 'Cambió el rol de una cuenta', new.nombre || ' (@' || new.usuario || '): ' || old.rol || ' → ' || new.rol);
  end if;
  return new;
end $$;
revoke all on function public.avisar_correo_rol() from public, anon, authenticated;

drop trigger if exists avisar_correo_rol on public.perfiles;
create trigger avisar_correo_rol after update on public.perfiles
  for each row execute function public.avisar_correo_rol();

-- Para probar desde el SQL Editor:  select public.probar_correo();
create or replace function public.probar_correo()
returns text language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from secretos where clave = 'correo_url') then
    return 'Falta guardar la dirección de Google (correo_url). Mira el paso 4 de GUIA-CORREO.md';
  end if;
  perform public._enviar_correo('prueba', 'Prueba de ECOACCIÓN SAN ROQUE', 'Si lees esto, Supabase ya puede escribirte por correo.');
  return 'Enviado. Revisa el correo en 1 o 2 minutos (y la carpeta de spam).';
end $$;
revoke all on function public.probar_correo() from public, anon, authenticated;

-- 2) DATOS PARA EL RESUMEN DIARIO Y EL INFORME SEMANAL -------------------------------------------
-- Solo responde si se le da la clave secreta. No devuelve usuarios de entrada ni contraseñas.
create or replace function public.reporte_correo(p_token text, p_dias int default 7)
returns json language plpgsql security definer set search_path = public as $$
declare
  tk text;
  d int := greatest(least(coalesce(p_dias, 7), 90), 1);
  hoy date := (now() at time zone 'America/Bogota')::date;
  ini timestamptz := ((hoy - (d - 1))::timestamp at time zone 'America/Bogota');
  ini_ant timestamptz := ((hoy - (2 * d - 1))::timestamp at time zone 'America/Bogota');
begin
  select valor into tk from secretos where clave = 'correo_token';
  if tk is null or p_token is distinct from tk then raise exception 'Sin permiso'; end if;
  return json_build_object(
    'desde', hoy - (d - 1), 'hasta', hoy, 'dias', d,
    'visitas', json_build_object(
      'ingresos',     (select count(*) from visitas where creada >= ini),
      'personas',     (select count(distinct visitante) from visitas where creada >= ini),
      'ingresos_ant', (select count(*) from visitas where creada >= ini_ant and creada < ini),
      'personas_ant', (select count(distinct visitante) from visitas where creada >= ini_ant and creada < ini)),
    'cuentas', json_build_object(
      'total',   (select count(*) from perfiles where rol = 'vecino'),
      'nuevas',  (select count(*) from perfiles where rol = 'vecino' and creada >= ini),
      'nuevas_ant', (select count(*) from perfiles where rol = 'vecino' and creada >= ini_ant and creada < ini)),
    'talleres', json_build_object(
      'hechos',     (select count(*) from calificaciones where creada >= ini),
      'hechos_ant', (select count(*) from calificaciones where creada >= ini_ant and creada < ini),
      'personas',   (select count(distinct usuario_id) from calificaciones where creada >= ini),
      'promedio',   (select coalesce(round(avg(puntaje)::numeric, 0), 0) from calificaciones where creada >= ini),
      'total',      (select count(*) from calificaciones)),
    'resenas', json_build_object(
      'nuevas',    (select count(*) from resenas where creada >= ini),
      'aprobadas', (select count(*) from resenas where aprobada),
      'promedio',  (select coalesce(round(avg(estrellas)::numeric, 1), 0) from resenas where aprobada),
      'pendientes',(select count(*) from resenas where not aprobada)),
    'fotos', json_build_object(
      'nuevas',    (select count(*) from fotos where creada >= ini),
      'aprobadas', (select count(*) from fotos where aprobada),
      'pendientes',(select count(*) from fotos where not aprobada)),
    'totales', json_build_object(
      'ingresos', (select count(*) from visitas),
      'personas', (select count(distinct visitante) from visitas)),
    'metas', (select coalesce(json_object_agg(clave, valor), '{}'::json) from ajustes),
    'por_dia', (
      select coalesce(json_agg(x order by x.dia), '[]'::json) from (
        select g::date as dia,
          (select count(*) from visitas v where (v.creada at time zone 'America/Bogota')::date = g::date) as ingresos,
          (select count(distinct v.visitante) from visitas v where (v.creada at time zone 'America/Bogota')::date = g::date) as personas,
          (select count(*) from perfiles p where p.rol = 'vecino' and (p.creada at time zone 'America/Bogota')::date = g::date) as cuentas
        from generate_series((hoy - (d - 1))::timestamp, hoy::timestamp, interval '1 day') g
      ) x),
    'ranking', (
      select coalesce(json_agg(t), '[]'::json) from (
        select p.nombre, sum(c.mejor)::int as puntos
        from (select usuario_id, max(puntaje) as mejor from calificaciones group by usuario_id, taller) c
        join perfiles p on p.id = c.usuario_id
        where p.rol = 'vecino'
        group by p.id, p.nombre
        order by puntos desc, p.nombre
        limit 5
      ) t)
  );
end $$;
revoke all on function public.reporte_correo(text, int) from public;
grant execute on function public.reporte_correo(text, int) to anon, authenticated;

-- 3) COMPROBACIÓN. Copia el valor «clave_secreta»: se pega en Google Apps Script (paso 2 de la guía). ---------
select valor as clave_secreta, 'Guárdala; no la pegues en el sitio, en WhatsApp ni en GitHub' as aviso
from public.secretos where clave = 'correo_token';
