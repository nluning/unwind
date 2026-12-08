# Anonymous user cleanup — plan

**Status: IN PROGRESS (2026-12-08).** Decision: [ADR-013](../adr/ADR-013-anonymous-user-cleanup.md).
Unblocks the deferred offline 401 re-auth fix from plan 29.

## Why

Every first-time visitor gets a `users` row (ADR-012) and nothing removes it.
This plan adds a daily job that deletes anonymous users with no data and no
recent session, plus expired sessions. No auth-flow or frontend change.

## Scope

In: the job, its scheduling, tests, an ops note, a privacy-notice sentence.
Out: lazy account creation, a longer-retention tier for users with only
`suggested` events (decide after step 0), changing the 401 handler.

## Steps

### 0. Measure on production first (no code)

Before building, count what the job would catch, so the retention and "empty"
definition are based on data. On the server (see `docs/ops/server-access.md`),
in `psql`:

```sql
-- total anonymous vs email users
SELECT (email IS NULL) AS anonymous, count(*) FROM users GROUP BY 1;

-- anonymous, older than 30 days, no valid session, no owned data
SELECT count(*) FROM users u
WHERE u.email IS NULL AND u.device_id IS NOT NULL
  AND u.created_at < now() - interval '30 days'
  AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = u.id AND s.expires_at > now())
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM usage_events e WHERE e.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM user_memories m WHERE m.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM user_hidden_activities h WHERE h.user_id = u.id);

-- same, but "only suggested events" (the possible second tier)
SELECT count(*) FROM users u
WHERE u.email IS NULL AND u.device_id IS NOT NULL
  AND u.created_at < now() - interval '30 days'
  AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = u.id AND s.expires_at > now())
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM user_memories m WHERE m.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM user_hidden_activities h WHERE h.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM usage_events e WHERE e.user_id = u.id AND e.action <> 'suggested');
```

Write the three numbers into the ADR's Negative section. If the first query
catches next to nothing, stop and reconsider the tier-two question before
building.

### 1. The job

`backend/src/jobs/cleanupAnonymousUsers.ts`:

- `ANONYMOUS_RETENTION_DAYS = 30` constant.
- `cleanupAnonymousUsers(pg: Pool, now = new Date())` returns
  `{ usersDeleted, sessionsDeleted }`:
  1. `DELETE FROM sessions WHERE expires_at < $1`
  2. `DELETE FROM users u WHERE <the four conditions from ADR-013>`
     with `created_at < $1 - 30 days` and `expires_at > $1` for the session
     check. Take `now` as a parameter instead of calling `now()` in SQL so
     tests can move time.
- Raw SQL with parameters (ADR-003). No batching needed at this scale.

### 2. Scheduling

`backend/src/jobs/scheduleCleanup.ts` (or inline in `server.ts`): after
`listen`, run once after ~60 s (so it does not compete with boot and the
healthcheck), then every 24 h. `setInterval(...).unref()`. Wrap each run in
try/catch, log `{ usersDeleted, sessionsDeleted }` at `info`, log failures at
`error` and send them to Sentry. Never let it throw into the process.

Started from `server.ts`, not `app.ts`, so `buildApp()` in tests starts no
timers.

### 3. Tests (`backend/tests/Integration/cleanup.spec.ts`)

Using the existing `setup.ts` helpers and an injected `now`:

- deletes an anonymous user older than 30 days with no data and no session
- keeps: an email user (even if old and empty); an anonymous user younger than
  30 days; one with an unexpired session; and one each with an owned activity,
  a usage event, a memory, a hidden activity
- deleting a user cascades their sessions and `api_usage`
- deletes expired sessions, keeps valid ones
- running twice in a row is a no-op the second time
- **schema guard:** query `information_schema` / `pg_constraint` for every
  foreign key referencing `users(id)` and assert each table is in either the
  job's "counts as data" list or an explicit ignore list (`sessions`,
  `api_usage`). Adding a table with `user_id` without deciding fails this test.
- a returning device: after cleanup, `POST /auth/device` with the same
  `device_id` returns 201 and a new user id

### 4. Docs

- `docs/ops/` (new short `anonymous-cleanup.md`, or a section in an existing
  runbook): what the job deletes, where the log line appears
  (`docs/ops/logs.md` for how to read it), how to run the dry-run query from
  step 0, how to disable it (env var `DISABLE_CLEANUP=1`, checked in the
  scheduler; add to `config.ts` as optional).
- `docs/adr/INDEX.md`: add the ADR-013 row.
- ADR-012: add a one-line "see ADR-013" under its Negative consequences.
- Privacy page (`PrivacyPage.vue` / `nl.json`): add one Dutch sentence that
  anonymous accounts without any saved data are deleted automatically after
  30 days of inactivity. Check the existing wording first, since it may
  already imply a different retention.
- Update `CLAUDE.md` status and `.claude/project_anonymous_users_rethink.md`
  once shipped.

### 5. Ship and verify

- Branch `feat/anonymous-cleanup` off `development`, PR, CI green, ask before
  merging (squash).
- After deploy, check the log line for the first run and compare
  `usersDeleted` with the step 0 count. Re-run the step 0 `SELECT count(*)`
  afterwards; it should be 0.
- Take a Postgres dump before the first production run (the first run is the
  largest delete and the only one that is hard to undo).

## Follow-ups this unblocks

- Plan 29's deferred 401 handling for anonymous users on outbox flush: now
  can silently re-run `deviceLogin` without worrying whether anonymous users
  are persisted differently later.
- Tier two (users with only `suggested` events), if the step 0 numbers
  justify it.

## Open questions

- Is 30 days the right window, or should it follow the session length
  exactly? Chosen to match session lifetime so nobody with a live session is
  ever deleted; revisit with step 0 data.
- Does Sentry user context (keyed on `user.id`) keep referencing deleted
  users? Harmless, and Sentry retains by its own policy.
