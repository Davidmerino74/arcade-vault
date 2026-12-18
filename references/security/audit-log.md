# Bitácora de auditorías de seguridad

## 2026-12-18 — alcance todo (db+app) — c33226f (+ cambios sin commit de SPEC 16)
- Estado: primera auditoría. Sin críticos ni altos. SPEC 16 verificada en remoto y código; solo queda el warning de leaked passwords (excepción Pro documentada).
- Advisors: security 1 warning (`auth_leaked_password_protection`, excepción aceptada); performance 1 info (`unused_index` `scores_user_id_idx`).
- Hallazgos:

| Sev | Área | Dónde | Estado | Arreglo propuesto |
|---|---|---|---|---|
| Medio | BD | grants `anon`/`authenticated` con DELETE/UPDATE/TRUNCATE/TRIGGER/REFERENCES sobre `games`, `scores`, `profiles` (RLS sin políticas de update/delete lo bloquea, pero TRUNCATE no pasa por RLS) | nuevo | migración `revoke all on public.games, public.scores, public.profiles from anon, authenticated;` + grants mínimos (select en las 3; insert en `scores`; insert en `profiles` a `authenticated`) |
| Bajo | BD | `storage.*` con grants amplios a anon/authenticated (por defecto de Supabase; sin buckets ni políticas del proyecto) | nuevo | sin acción mientras no se use Storage |
| Bajo | BD | `rls_auto_enable()` con `search_path=pg_catalog` (no `''`); ya sin EXECUTE para anon/authenticated/public | nuevo | opcional, es función de plantilla Supabase |
| Bajo | App | `scores` anónimo: el INSERT con `user_id null` también lo puede hacer un usuario autenticado con otro nombre libre (diseño aceptado) | nuevo | ninguno |
| Info | Perf | índice `scores_user_id_idx` sin uso (FK; útil al crecer) | nuevo | mantener |
| Info | Repo | `.env.template` contiene URL y publishable key (públicas por diseño); `.env*` ignorado | nuevo | ninguno |

- Verificado OK: RLS activo en 3 tablas; políticas sin `true` en escritura (solo select público); `profiles` sin update/delete; `scores_insert_playable` con rama anónima (trim + no registrado) y de cuenta (`user_id=auth.uid()` + username propio); sin update/delete en scores; `handle_new_user` security definer, `search_path=''`, sin EXECUTE para anon/auth, `on conflict do nothing` (no rompe registro); constraints de `profiles.username` y `scores`; migración 20261218120000 aplicada en remoto (list_migrations) y sin deriva con `supabase/migrations/`; RPC `rls_auto_enable` con publishable key -> 401/42501; headers en `next.config.ts` (HSTS solo producción, sin preload); `proxy.ts` matcher y `getClaims()`; `safeNext` correcto; `submitScore` valida en servidor y deriva user/username de sesión; contacto sin inyección de cabeceras (destinatario fijo por env, saltos de línea quitados del asunto); sin `dangerouslySetInnerHTML`; `"use cache"` solo con cliente público; `/api/health` sin datos internos; cliente/servidor solo con publishable key; sin secretos en código; `npm audit --omit=dev`: 0 vulnerabilidades; logs 401/403 últimas 24 h: ninguno.
- Aceptados: sin CSP; sin captcha ni rate limit propio; sin rate limit de `submitScore` ni anti-trampas; sin moderación de nombres; leaked password protection (plan gratuito, documentado); SMTP por defecto (2 emails/h).
- Pendiente del desarrollador: confirmar en dashboard confirmación de email, requisitos de contraseña (mín. 8 + minúscula/mayúscula/número/símbolo), rate limit 10/5 min, Site URL y Redirect URLs sin comodines abiertos (la README lista `http://localhost:3000/**` y `https://<dominio>/**`: acotar al dominio real al desplegar); decidir sobre revoke de grants; commit de los cambios de SPEC 16 (migración ya aplicada en remoto pero sin commitear).
- No verificado: headers por `curl -I` (sin servidor en localhost:3000); prueba de INSERT anónimo/reservado (no se insertó nada, BD de producción); PATCH/DELETE con publishable key devolvió 200 con `[]` sobre filtros sin coincidencias (no concluyente; se apoya en `pg_policies`); ajustes del dashboard.
