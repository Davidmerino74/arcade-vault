---
name: baseline-2026-12-18
description: Línea base de seguridad verificada 2026-12-18 y excepciones aceptadas de Arcade Vault
metadata:
  type: project
---

Verificado 2026-12-18: RLS en games/scores/profiles; políticas: games/profiles/scores select público, profiles_insert_own, scores_insert_playable; sin update/delete. Funciones public: handle_new_user (secdef, search_path '') y rls_auto_enable (revocada a public/anon/authenticated, search_path pg_catalog). Migración revoke_rls_auto_enable aplicada. npm audit 0 vulns. Advisors: solo leaked password (excepción plan gratuito).

Recurrentes/aceptados: grants amplios (DELETE/UPDATE/TRUNCATE) a anon/authenticated en tablas public por defecto de Supabase (hallazgo medio propuesto: revocar); storage.* grants por defecto; sin CSP/captcha/rate limit submitScore.

**How to apply:** en próximas pasadas comparar con `references/security/audit-log.md`; no re-reportar aceptados. Sin servidor local no hay curl -I. Ventana query_logs máx 24 h. La publishable key está en .env.template (pública por diseño).
