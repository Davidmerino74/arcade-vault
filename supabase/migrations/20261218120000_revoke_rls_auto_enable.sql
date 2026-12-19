-- SPEC 16: rls_auto_enable() es una función security definer de un event trigger.
-- No debe ser invocable por RPC desde la API pública.
-- Idempotente: la función viene de la opción de plataforma "RLS automático"; si el proyecto
-- (p. ej. producción) se creó sin ella, no hay nada que revocar.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end
$$;
