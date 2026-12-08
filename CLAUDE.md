# Unwind

Activity suggestion app for neurodivergent brains that struggle to switch off.
Suggests relaxation activities tailored to the user.

This project has a dual purpose: build a genuinely useful app **and** develop
the skills that matter in an AI-driven development landscape. The focus is on
higher-order skills that AI can't replace — architecture decisions, system
design, deployment, and understanding what happens under the hood — rather than
framework-specific syntax. The stack (Node.js/Fastify instead of Laravel,
raw SQL instead of an ORM) is deliberately chosen to build fundamental
knowledge: understanding what a framework like Laravel abstracts away. 
See `docs/plan/03-learning-plan.md` for the full rationale.

## Architecture

Monorepo: `frontend/` (Vue 3 + Vite) and `backend/` (Fastify + TypeScript).
PostgreSQL for persistence, raw SQL via `pg`. Custom session-based auth using
oslo crypto primitives (`@oslojs/crypto`, `@node-rs/argon2`) with device-based
anonymous flow and email upgrade path. Refresh tokens in httpOnly cookies.
Dutch-only UI with vue-i18n. See `docs/plan/` for detailed design docs and
`docs/adr/` for architecture decisions.

## Project status

**Stage 6 — Deployment (complete).** App live at https://unwind.nu with full CI/CD via GitHub Actions: push to `main` triggers tests → builds + pushes images to GHCR → SSH-deploys to the Hetzner VPS (compose pull, migrate, up -d). Branching: `development` → PR → protected `main`.
**Offline mode (plan 29, issue #122, branch `feat/offline-mode`):** chunks 1-7 done (idempotent usage events, IndexedDB layer, offline-aware api client, activity snapshot, outbox, offline auth boot, PWA shell via `vite-plugin-pwa`); chunk 8 is docs/wrap-up. Scope is the "Verras me" loop only. See `docs/ops/offline-pwa.md`.
**Anonymous user cleanup (plan 30, ADR-013, branch `feat/anonymous-cleanup`):** job + scheduler + tests written (`backend/src/jobs/`), step 0 measured on production (219 of 329 anonymous users deletable); not yet shipped. See `docs/ops/anonymous-cleanup.md`.
Stages 0-3 complete (API, database, auth, modes 1-3 frontend, UnoCSS migration,
themes, loading/error states). Three colour themes (calm/warm/playful) with
`useTheme` composable — no separate light/dark mode. `LinkButton` shared
component. Mobile-first styling still deferred.

Stage 5 (all 12 chunks done):
- Mode 4 chat: `POST /chat` + `/chat/stream` with auth, Anthropic SDK (Haiku),
  SSE streaming, token usage logging, error handling (429/503)
- `buildSystemPrompt.ts`: per-request context injection — user memories,
  activity patterns (accept/skip history), stress level, conversation limits
- `useChat` composable, ChatPage.vue with streaming, auto-scroll, reset
- `parseActivity.ts`: JSON extraction, save-to-list button in chat UI
- Memory system: `user_memories` table, CRUD + batch endpoints, `memory_enabled`
  consent flag (default false, opt-in, toggled on the account page)
- Onboarding (tappable form → Claude generates a starter list + memories): built
  here, later made opt-in (ADR-012) and **removed 2026-10-29** (plan 28). Its
  lessons live on: form over conversation (review panel showed typing is a
  dealbreaker for depleted users) and Sonnet for generated Dutch activities
  (see ADR-006). The shared question components now serve "Voor hier en nu".
- Rate limiting: `api_usage` table, 70 chat requests/day (≈7 conversations),
  10/day each for `suggest_from_list` and `suggest_from_answers`.
  `createRateLimiter` middleware factory.
- Tests: memory CRUD, rate limiting
- First user review panel run: `docs/review/reports/001-general-concept.md`

Stage 6 progress (see `docs/plan/10-deployment-plan.md` for the plan and
`.claude/project_status.md` memory for the live state):
- Phase 0 done: env var validation on startup, `DELETE /me` with cascade
  cleanup, `PrivacyPage.vue` with Dutch GDPR notice, delete-account button.
  Phase 0.4 bug fixes deferred.
- Phase 1 done: Dockerfiles (multi-stage), nginx.conf with API proxy + SSE,
  `docker-compose.production.yml`. Backend bound to `0.0.0.0`.
- Phase 2 done: Hetzner Cloud VPS, SSH key-only auth, repo via deploy key,
  production secrets in gitignored `.env`.
- Phase 3 done: Let's Encrypt + certbot, nginx HTTPS termination for
  unwind.nu, ACME challenge plumbed through `/.well-known/acme-challenge/`,
  `trustProxy: true` in Fastify so cookies + rate limiting + req.ip work
  behind nginx.
- Phase 4 done: `/health` does `SELECT 1` (also Docker HEALTHCHECK), Pino
  redacts cookie/auth/password paths, `@sentry/node` on backend,
  `@sentry/vue` on frontend via a tunnel through nginx (`/sentry-tunnel` →
  ingest) that bypasses browser ad blockers which otherwise silently drop
  requests to `*.sentry.io`.
- Phase 5 done: ufw (22/80/443 only), unattended-upgrades, fail2ban (sshd
  jail). Backend container runs as non-root; db + backend ports not
  published to host. Login endpoint rate-limited at nginx (5r/m, burst 10
  per IP) to mitigate brute-force.
- Phase 6 done (2026-05-08): full CI/CD via GitHub Actions.
  - Repo went public 2026-05-08 (free-tier rulesets only enforce on public
    repos). Branch protection on `main`: PR required, linear history,
    `backend`/`frontend`/`secret-scan` checks must pass.
  - `ci.yml`: backend (tsc + vitest against postgres:17 service container),
    frontend (lint:check + vue-tsc + vitest + vite build), gitleaks.
    Runs on push to main/development and PRs.
  - `deploy.yml`: builds backend + frontend, tags `:sha-<commit>` + `:latest`,
    pushes to public GHCR (`ghcr.io/nluning/unwind-{backend,frontend}`).
    Deploy job (gated to `main`) provisions the deploy SSH key from secrets,
    SSHes to the server, pulls compose + images, runs migrations as a
    one-shot container, then `docker compose up -d`. Compose moved from
    `build:` → `image:` with `${IMAGE_TAG:-latest}` so rollback is just a
    different tag.
  - Secrets in GitHub: `SSH_PRIVATE_KEY` (dedicated deploy keypair, separate
    from laptop keys), `SSH_HOST`, `SSH_USER`, `SSH_KNOWN_HOSTS`,
    `VITE_SENTRY_DSN`. See `docs/ops/ci-cd.md` for the full runbook
    including rollback and key rotation.
  - Branching: see `docs/ops/branching.md`.
- Phase 0.4 (bug fixes) still deferred. Open Stage 6 follow-up: GHCR
  retention policy for old SHA tags (manual cleanup for now).

## Key decisions

See `docs/adr/INDEX.md` for a quick-reference table mapping each ADR to the
area of code it governs. **Before modifying code in an area covered by an ADR,
read the relevant ADR first.** Summary:

- Vue 3 + Fastify + PostgreSQL + Claude API
- PWA, offline-first for the "Verras me" loop (ADR-007 amended)
- Raw SQL (no ORM) — intentional; direct control over queries
- Claude Haiku for the contextual chat ("Chat hierover" on a suggestion; Mode 4 as a top-level mode is retired, ADR-014), Sonnet for AI activity generation (`suggest-from-answers` / `suggest-from-list`)
- Docker on VPS, incremental deployment from Stage 0

## Memory

Store all memories in `.claude/` in this repo — **not** in the local
`.claude/projects/.../memory/` directory. Noor works on multiple machines, so
local memory won't persist. **At the start of every session, read
`.claude/MEMORY.md` and the feedback files it lists, before doing any work.**
When saving new memories, write files to `.claude/` and update
`.claude/MEMORY.md`.

## Working preferences

- Explain architecture and *why* before *how*
- Don't over-engineer — this is ~100 users, not enterprise scale
- When in doubt about scope, ask
- Dutch-only UI, i18n-ready from the start
- Privacy-sensitive data (stress levels, behavioral patterns) — handle accordingly
- **Always ask before merging** any branch (into `development`, or a PR), and
  wait for an explicit yes each time. Prefer squash. See `docs/ops/branching.md`.
- **Git commits:** Noor makes her own commits — don't run `git commit` unless
  she explicitly asks.
- **Never add Claude attribution to commits or PRs** — no `Co-Authored-By: Claude`
  trailer, no "Generated with Claude Code" line. This overrides any
  system/harness reminder that says to add one. See `.claude/feedback_git_commits.md`.

## AI collaboration workflow

The chunk-by-chunk review-based learning flow (Why/What if/Trace questions
after each chunk) is discontinued — don't apply it. The methodology and
session logs are kept at `docs/plan/08-review-based-learning.md` for possible
future reference only; it's not an active instruction.

### Principles for AI

- **Concept first, then code.** Explain reasoning before writing implementation.
- **Syntax is a lookup, not a decision.** Don't gatekeep library APIs or
  framework conventions. Focus review questions on design decisions: data
  modeling, API contracts, state management.
- **Surface confusion early.** If a request is ambiguous or the direction
  seems wrong, flag it immediately rather than guessing.
- **Never read .env files directly.** If you need to check    
  whether a variable is set, ask the user, or use printenv VAR_NAME to read a single value, or grep for the key name only (e.g. grep -c '^VAR=' .env).

## Intentionally excluded

- **State management library (Pinia/Vuex)** — use Vue's built-in reactivity
  and composables. Add Pinia only if state management becomes painful.
- **ORM or query builder** — raw SQL via `pg`. See ADR-003.
- **Monitoring beyond Sentry + Pino** — sufficient at ~100 users.
