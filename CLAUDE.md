# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault: online platform to play games and compete for highest score. Early stage — currently only the Create Next App scaffold.

Workflow is Spec Driven Design via `/spec` and `/spec-impl` skills (from `npx skills@latest add Klerith/fernando-skills`). Follow those skills' conventions when adding features.

## Commands

- `npm run dev` — dev server (Turbopack)
- `npm run build` — production build (also type-checks)
- `npm run lint` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)
- No test runner configured yet.

## Stack & config notes

- Next.js 16.5.1 App Router (`app/`), React 19.3, TypeScript strict, path alias `@/*` → repo root.
- Next 16 APIs differ from training data: check `node_modules/next/dist/docs/` before writing code (e.g. global `LayoutProps<"/">` / `PageProps` types used instead of hand-written props).
- `next.config.ts` enables `cacheComponents` and `partialPrefetching` — affects data fetching/caching semantics (dynamic data needs `<Suspense>` / `"use cache"`); read the docs for these before writing data-loading code.
- Tailwind CSS v4, wired via `@tailwindcss/turbopack` loader in `next.config.ts` (no `tailwind.config`, no PostCSS config). Theme tokens defined with `@theme inline` in `app/globals.css`.
- `experimental.agentFeedback` is on: AGENTS.md feedback-pass instructions apply.
