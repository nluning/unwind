# ADR-014: Retire the four discovery modes — "Verras me" is the only entry

## Status: Accepted (decided 2026-06-09 in plan 20; written down retroactively 2026-12-08)

## Context

The original concept (`docs/plan/01-app-concept.md`) had four parallel
"modes" of discovery: Mode 1 "Just suggest something" (random), Mode 2 "I'm
stressed" (stress-level filter), Mode 3 "Counterbalance my day"
(Head/Hands/Heart filter) and Mode 4 "Help me figure it out" (AI chat). Mode 1
was the default; the others sat behind navigation. All four were built in
stages 3 and 5 and given user-facing names in plan 18 ("Verras me / Ik ben op /
Wat heb ik nodig? / Praat met me").

The user-review panel found the structure wrong for the target audience, in
three steps:

- **Report 001 / 003 (general concept, menu):** navigation itself is choice
  stress for users who opened the app because they can't decide. Nobody's
  primary mode was Mode 4.
- **Report 004 (app purpose and flow, 2026-05-19):** usage per mode, as
  simulated by the personas: Mode 1 used by everyone; Mode 2 barely used
  (self-rating stress fails for alexithymia/anhedonia); Mode 3 used by two
  personas, and its Head/Hands/Heart abstraction asks users to classify their
  own day retroactively; Mode 4 had zero regular usage, since everyone bounced
  off the empty text field. The expert lenses' conclusion: *modes 2 and 3 are
  filters, not modes* — "three of the four modes are doing the same thing with
  different `WHERE` clauses". Four front doors dilute the habit; "one door,
  deepened" is better.
- **Reports 005–007:** open free-text chat is a verbal-fluency ask at the
  moment users have the least of it. AI belongs in *authoring the list*
  (generation from the user's own list and history), not as a parallel
  discovery route.

Alternatives considered: keep all four behind a menu (status quo, rejected as
above); delete Modes 2–4 outright; or retire them from the UI but keep the code.

## Decision

**"Verras me" (`/suggest`) is the only discovery route.** Plan 20 §1: "Other
modes go away. Leave a hook (no UI) for a future user setting to re-enable
them. Don't build that setting now."

- **Mode 1** becomes the app itself and the hub of the navigation (plan 22).
- **Modes 2 and 3 are replaced by filters on the Suggest page** (plan 24,
  issue #94): an optional stress level (1–5) and inclusive Head/Hands/Heart
  categories, applied client-side to the already-fetched pool. Same logic,
  no separate page, no mode switch.
- **Mode 4 chat is demoted from a mode to a contextual action**: the swipe-up
  sheet on a suggestion has "Chat hierover" (plan 25, issue #98), which opens
  `/chat` with the current activity as hidden context. There is no menu link
  (issue #88, "chatfunctie terug", is closed by this).
- **AI moves out of the discovery flow and into list-building, as two
  tap-only paths in the menu**, both Sonnet (ADR-006), each limited to 10
  requests/day:
  - "Voor hier en nu" (`/quick-suggest`, `POST
    /activities/suggest-from-answers`): three concrete questions about the
    moment, one activity back. Signal: in-the-moment context.
  - "Laat mijn lijst groeien" (`/suggest-from-list`, `POST
    /activities/suggest-from-list`): three activities derived from the
    user's own list and accept history, no input needed. Signal: observed
    behaviour, not self-report. The swipe-up "Meer van dit" action reuses this
    endpoint with the current activity as seed.

  The split follows the review panel's finding that the two signals suit
  different moments, and that neither may require free text. It replaces the
  earlier idea of one AI screen with three input modes (plan 19 §1) and the
  open Mode 4 chat as the AI entry point.
- **Code is orphaned, not deleted.** `/stress` and `/counterbalance` (and
  `/chat` before plan 25) remain in `router/index.ts`, reachable by URL only,
  with a comment pointing at plan 20 §1. This separates "not on the critical
  path" from "deleted" and keeps the door open for a future opt-in setting.

## Consequences

- The depleted user sees one screen and one decision (accept or skip). The
  home screen carries no mode choice, which was the point of the review
  findings.
- Stress and category steering still exist, but only for users who go looking
  (filter button), and without the self-report burden being the entry point.
- Cost: `StressPage`, `CounterbalancePage`, their routes and the free-text
  chat UI are dormant code that still has to compile, be linted and keep its
  i18n keys. Plan 22 notes the dormant pages' header chevron collides with the
  global home button. If the "re-enable via setting" idea is not picked up,
  delete them (the `adr`/`evaluate` dead-code check should flag them).
- Backend `POST /chat` and `/chat/stream` (Haiku, per-day rate limit,
  memory injection) stay live because of the contextual chat entry.
- Docs that still say "Mode 1–4" (concept doc, ADR-006's title, CLAUDE.md's
  "Mode 4 chat (retired)") describe history. ADR-006's addendum says chat is
  "retired", which is accurate for the *mode* but not for the contextual
  chat that still runs on Haiku.
- Offline support (ADR-007) is scoped to the "Verras me" loop only; this
  decision is what made that scope small enough to ship.
- Not decided here: whether to delete the orphaned pages, and whether
  Mode 3's Head/Hands/Heart abstraction should be replaced by the concrete
  tappable prompts report 004 suggested.
