# Anonymous user cleanup

Runbook for the daily job that removes abandoned anonymous users. Decision:
[ADR-013](../adr/ADR-013-anonymous-user-cleanup.md). Plan:
`docs/plan/30-anonymous-user-cleanup.md`.

## What it deletes

Code: `backend/src/jobs/cleanupAnonymousUsers.ts`. Each run:

1. Deletes sessions with `expires_at < now`.
2. Deletes users where **all** of these hold:
   - `email IS NULL` and `device_id IS NOT NULL` (anonymous)
   - `created_at` older than 30 days
   - no unexpired session
   - no rows in `activities`, `usage_events`, `user_memories` or
     `user_hidden_activities`

`sessions` and `api_usage` are removed with the user (`ON DELETE CASCADE`).
Email accounts are never touched. A deleted device that returns gets a new
user through `POST /auth/device`; nothing is visible to them.

## When it runs

Started from `server.ts` (`scheduleCleanup.ts`): once about 60 s after boot,
then every 24 h. Every deploy restarts the backend and so triggers a run; the
job is idempotent.

## Reading the result

One `info` line per run, `Anonymous user cleanup finished`, with
`usersDeleted` and `sessionsDeleted`. Failures are logged at `error`
(`Anonymous user cleanup failed`) and sent to Sentry. See `docs/ops/logs.md`
for how to pull backend logs:

```bash
docker compose -f docker-compose.production.yml logs backend --since 24h \
  | grep 'cleanup'
```

## Dry run (what would be deleted)

In `psql` on the server (open it as in `docs/ops/logs.md` / `server-access.md`):

```bash
docker compose -f docker-compose.production.yml exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Run the second query from plan 30, step 0. It should return 0 right after a
run.

## Disabling it

Set `DISABLE_CLEANUP=1` in the backend's environment on the server and
recreate the backend container. The scheduler then logs
`Anonymous user cleanup disabled` and starts no timers.

## Before the first production run

The first run is the largest delete (about 219 users at the 2026-12-08
measurement) and the only one that is hard to undo. Take a dump first:

```bash
docker compose -f docker-compose.production.yml exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > unwind-before-cleanup.sql
```

## Adding a table with `user_id`

The schema-guard test in `backend/tests/Integration/cleanup.spec.ts` fails
when a table references `users(id)` and is in neither `USER_DATA_TABLES` nor
`IGNORED_USER_TABLES`. If the table holds user data, add it to the list **and**
add a `NOT EXISTS` clause to the job's SQL; otherwise users with rows in it
would be deleted.
