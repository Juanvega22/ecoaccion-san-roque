-- SOLO si ya ejecutaste antes el archivo grande de la base de datos y quieres AGREGAR esta función:
-- Supabase → SQL Editor → New query → pega esto → Run. (Si aún no has ejecutado el archivo grande, no hace falta: ya la incluye.)

-- Restablecer la contraseña de una cuenta (solo master_admin). Para quien olvidó su clave.
create or replace function public.restablecer_clave(p_id uuid, p_clave text)
returns text language plpgsql security definer set search_path = public, auth, extensions as $$
declare v perfiles%rowtype;
begin
  if not public.es_admin() then
    raise exception 'Solo el administrador máster puede restablecer contraseñas.' using errcode = '42501';
  end if;
  if p_clave is null or length(p_clave) < 8 then raise exception 'La contraseña debe tener mínimo 8 caracteres.'; end if;
  select * into v from perfiles where id = p_id;
  if not found then raise exception 'Esa cuenta no existe.'; end if;
  if v.rol = 'master_admin' and p_id <> auth.uid() then raise exception 'No puedes cambiar la contraseña de otro administrador máster.'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_clave, extensions.gen_salt('bf', 10)), updated_at = now() where id = p_id;
  perform log_act(auth.uid(), 'moderacion', 'Restableció la contraseña de @' || v.usuario);
  return v.usuario;
end $$;
revoke all on function public.restablecer_clave(uuid, text) from public, anon;
grant execute on function public.restablecer_clave(uuid, text) to authenticated;
