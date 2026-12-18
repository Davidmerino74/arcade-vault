-- SPEC 16: rls_auto_enable() es una función security definer de un event trigger.
-- No debe ser invocable por RPC desde la API pública.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
