# ADR-013: Clean up abandoned anonymous users with a scheduled job

## Status: Proposed (2026-11-27)

## Context

ADR-012 made device-anonymous auth the default: the first app load calls
`POST /auth/device`, which inserts a `users` row (`email IS NULL`,
`device_id` set) if the device id is new. The row is needed because
activities, usage events, memories, hidden activities, rate limiting and the
session itself all hang off `user_id`.

ADR-012 lists the costs for users who *do* use the app (data loss on cleared
storage, no cross-device sync) but not the cost on the server side: every
visitor who opens the app once, looks around and never returns leaves a row
behind forever. Noor raised this on 2026-11-02 (see
`.claude/project_anonymous_users_rethink.md`). Nothing deletes anonymous
users except `DELETE /me`, which the user has to trigger themselves, and
expired sessions are only deleted lazily when someone presents that exact
token (`validateSession`).

At ~100 users the table is not a performance problem. The real costs are:

- **Meaningless data.** Rows that will never be used, and that make "how many
  users do we have" unanswerable without a filter.
- **Privacy.** A device id plus a creation timestamp is personal data under
  GDPR. Keeping it indefinitely for a visitor who got nothing from it is
  weaker than "keep it as long as it is useful" (storage limitation).
- **Open design question.** The deferred offline 401 fix (plan 29) is blocked
  on whether anonymous users are persisted the way they are now.

## Decision

Keep creating anonymous users on first load (ADR-012 is unchanged). Add a
daily job that deletes anonymous users who never did anything and have not
been around for 30 days.

### What gets deleted

A user is deleted when **all** of these hold:

1. `email IS NULL` and `device_id IS NOT NULL` (anonymous; email accounts are
   never touched).
2. `created_at` is older than 30 days.
3. No unexpired session. Sessions are 30 days with sliding renewal
   (`validateSession`), so "no valid session" means no authenticated request
   for roughly 15 to 30 days.
4. No user-owned data: no rows in `activities` (own or AI-generated; base
   activities have `user_id IS NULL`), `usage_events`, `user_memories` or
   `user_hidden_activities`.

`sessions` and `api_usage` rows are not considered. They carry no user value,
and `ON DELETE CASCADE` removes them with the user. API usage rows older than
30 days are outside every rate-limit window anyway.

The same job also deletes expired sessions (`expires_at < now()`), since
nothing else does and they pile up for exactly the same reason.

### Where it runs

In the backend process: a function `cleanupAnonymousUsers(pg)` in
`backend/src/jobs/`, started from `server.ts` (not `app.ts`, so integration
tests do not start timers). It runs once shortly after boot and then every
24 hours via an `unref()`'d `setInterval`. It logs how many users and sessions
it removed. It is a single `DELETE ... WHERE NOT EXISTS` statement, so it is
idempotent and safe to run repeatedly or from several instances.

### Why a returning visitor is not affected

If a deleted user comes back, `/me` returns 401, the boot sequence runs
`POST /auth/device` with the id still in localStorage, finds no row and
creates a fresh one. They had no data, so nothing is lost and nothing is
visible.

## Consequences

### Positive

- The `users` table converges on "people who actually used the app".
- Retention is bounded and can be stated in the privacy notice.
- No change to the auth flow, `/me`, the router guard or the frontend.
- Cheap to test: it is one SQL statement plus a scheduler.

### Negative

- **"Empty" is conservative.** A visitor who taps through a few suggestions
  creates `usage_events` rows (action `suggested`) and is kept forever. The
  job removes only people who never got as far as a suggestion event. How much
  that catches has to be measured on production first (plan 30, step 0). If it
  catches too little, a second, longer-retention tier for users with only
  `suggested` events is a follow-up decision, not part of this one.
  **Measured on production (2026-12-08, plan 30 step 0):** 335 users, of which
  329 anonymous and 6 with an email. 219 anonymous users are older than 30
  days with no unexpired session and no owned data, so the job would remove
  about two thirds of the anonymous rows on its first run. Counting users with
  only `suggested` events as empty also gives 219, so nobody falls in that
  group yet and the second tier adds nothing today.
- **The definition of "has data" is a hand-maintained list of tables.** A
  future table with a `user_id` that is not added to the job would let the
  job delete users who have rows in it (the cascade would silently delete
  those rows too). Mitigated by a test that reads every foreign key to
  `users(id)` from `information_schema` and fails if one is neither in the
  job's list nor in the explicit ignore list.
- **The job lives in the API process.** A bug that throws is caught and
  logged, never crashes the server, but the job shares the connection pool
  and the event loop. Fine at this scale.
- **A job that runs on every restart.** Each deploy triggers a run. This is
  harmless (idempotent) but is a reason to keep the statement cheap.

### Neutral

- **Race on return.** A user whose last session expired could call
  `/auth/device` at the same moment the job deletes them. The foreign key
  makes the session insert fail rather than create an orphan, the client
  retries on its next boot, and a user in this state has no data. Accepted.
- **Offline outbox.** A device offline for more than 30 days with queued
  events hits a 401 on flush (the deferred plan 29 follow-up). That is
  already true once the session expires and this decision does not make it
  worse: a user with queued events *and* no server-side data is the only
  case where the job and the outbox overlap, and the outbox entries are only
  ever created by an authenticated session within the last 30 days.
- **Rate-limit evasion.** Clearing storage gives a fresh device id and a
  fresh quota. This is pre-existing and not changed here.

## Alternatives considered

- **Create the account lazily (on the first save).** Cleanest in principle:
  a visitor who only looks costs nothing. Rejected for now because it changes
  `/me`, the router guard, the offline boot path and the shared 401 handler,
  and the AI endpoints and rate limiting need a `user_id` before the first
  "save" (suggest-from-answers is used before anything is saved). Revisit if
  the cleanup job turns out not to be enough.
- **Keep everything local until the user upgrades.** Rejected: rate limiting
  and the AI endpoints are server-side per user, and it would be a rewrite
  of the data layer for a ~100-user app.
- **Host cron running a one-shot container (like `migrate`).** Isolates the job
  from the API process. Rejected because the crontab would live on the server
  outside git, so it is not reproducible from a fresh VPS and is easy to
  forget. The in-process job is versioned and deploys with the code.
- **`pg_cron` inside Postgres.** Needs an extension and a custom image for one
  statement. Rejected as over-engineered.
- **Delete on a shorter window (e.g. 7 days).** Rejected: it would cut into
  the sliding-session window and delete users who are merely infrequent.
