# ADR-013: Duration and category pills are opt-in, stored per device

## Status: Accepted

## Context

Every activity card (suggestion results, the activity list, the activity card
component) showed a duration pill ("15 min") and category pills (Head / Hands /
Heart). Both are rendered by `ActivityChips.vue`.

Unwind's audience is neurodivergent users who struggle to switch off. For them
a duration label can turn a relaxation suggestion into a small task: it invites
"do I have time for this?", can read as a deadline, and makes overrunning feel
like failing at relaxing. For AI-generated suggestions the number is also only
an estimate, so a wrong value costs trust. Category pills are extra information
to process on a screen that is meant to ask as little as possible. This follows
the direction of the pictogram / less-text work and the ADR-012 principle that
the app should not put decisions or load in front of a depleted user.

The counter-argument is real: for some ADHD users a bounded commitment ("just
5 minutes") lowers the barrier to starting, and a duration helps with time
blindness. So removing the pills outright would hurt part of the audience.

Alternatives considered:

- **Always show both** (status quo) — keeps the helpful case, but imposes the
  pressure and noise on everyone.
- **Remove both permanently** — simplest, but throws away something part of
  the audience values. Duration is still useful as data either way.
- **Default on, opt-out** — the same load for everyone who never opens the
  menu, which is most users of a low-decision-capacity app.

## Decision

Both pills are hidden by default and each can be turned on with its own switch
under the "Instellingen" header on the account page ("Toon tijd bij
activiteiten", "Toon categorie bij activiteiten"). The account page was chosen
over the menu so the menu stays a short navigation list.

- State lives in `useDisplayPreferences`, a module-level composable backed by
  `localStorage` (`unwind-show-duration`, `unwind-show-categories`). Anything
  other than an explicit `'true'` means hidden. This mirrors `useTheme`.
- `ActivityChips` reads the preferences itself, so every call site is covered
  without changes. When neither pill is visible the wrapper is not rendered,
  so no empty padded row is left behind.
- The data is untouched: `suggested_duration` / `duration_minutes` and
  categories are still stored, returned and used for suggestion weighting.
  Only display changes.

Per-device storage was chosen over a backend column because the setting is
cosmetic, works offline (ADR-007), and works for anonymous device users
(ADR-012) without a new endpoint or migration.

## Consequences

- **Easier:** the default screen carries less information; no new backend
  surface; works offline and for anonymous users.
- **Harder / accepted:** the preference does not follow a user to another
  device or browser, and is lost when browser storage is cleared. Users who
  want the pills have to find the account-page switch once per device. The
  switches sit on a page named "Account" but work without one, and the page
  does not say they are device-only.
- The "default off" choice is a judgment call about the audience, not measured
  data. If the user review panel or real feedback shows most users turn the
  pills on, revisit the default.
- If more display options appear, `useDisplayPreferences` is the place to add
  them. Moving to account-level storage later is a contained change: the
  composable is the only reader and writer.
