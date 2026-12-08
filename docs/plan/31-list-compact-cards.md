# Plan 31: compact Mijn lijst cards (show more) + pill icons

Issue: #129 · Branch: none, committed straight on `development` · ADRs read: ADR-010 (activity title/description go through `useActivityTranslation`, categories via `categories.<name>`; both stay as is)

## Context

On Mijn lijst every card shows title, description, pills, and edit/delete at once. For depleted users that is a lot to read. The card should show only the title and a "show more" chevron; everything else appears on expand. The pills on the list are plain text spans, so they miss the time and category icons that `ActivityChips` already draws in the suggest loop. Follow-up to the pictogram work (#127, plan 30). Frontend only: no backend, no migration.

## Approach (why)

- **Reuse `ActivityChips` instead of fixing the inline pills.** The list page duplicates the chip markup. One component keeps time and category icons identical on every screen.
- **Replace `category?: string` with `categories?: string[]`** in `ActivityChips` (one chip per category, same icon-or-written-name fallback). Two props for one concept would be a smell. `SuggestionList` is the only caller that passes a category, so it adapts: `:categories="suggestion.category ? [suggestion.category] : []"`.
- **Expand state lives in the page** as `expandedIds = ref(new Set<string>())` (same pattern as `done` in `SuggestionList`), not a new per-card component. The existing page tests mount the page with `shallowMount` and find `IconButton`/`ConfirmDeleteButton` directly. A child component would be stubbed away and break them.
- **`v-if`, not `v-show`, for the expanded body.** Collapsing resets `ConfirmDeleteButton`, so a half-armed delete ("Zeker weten?") can never be left behind in a hidden card. No `aria-controls`; `aria-expanded` carries the state.
- **Stress-range pill dropped** (decision from Noor): no stress icon exists in the pictogram set, and the range is still visible on the edit page.

## Changes

1. `frontend/src/components/ActivityChips.vue`: `categories?: string[]` prop (default `[]`), `v-for` over it; update the header comment.
2. `frontend/src/components/SuggestionList.vue`: pass `categories` (see above).
3. `frontend/src/pages/ActivitiesListPage.vue`:
   - Row: `<h3>` title + `IconButton` (variant ghost, 44px from `IconButton`) with `:aria-expanded`, label `activitiesList.showMore` / `showLess` including the title so each card's button is distinguishable by screen reader.
   - Icon: `ChevronDownIcon` when collapsed, `ChevronUpIcon` when expanded: the artifact's "Show more" / "Show less" pair (`Unwind Pictograms 2.html`), same as `StatsPage`.
   - Expanded (`v-if`): description, `<ActivityChips :duration :categories flush />`, then the existing edit (non-base only) and delete actions unchanged.
   - Remove the inline `uw-chip` spans and the stress pill.
4. `frontend/src/components/icons/ShowIcon.vue`: left in place, unused. The artifact's "Show" (aria-label "Bekijken") means view/open, not expand; the comment now says so.
5. `frontend/src/locales/nl.json`: add `activitiesList.showMore` ("Meer laten zien: {title}") and `showLess` ("Minder laten zien: {title}"); remove `activitiesList.stressRangeLabel` (only used on this page, verified by grep).

## Tests (Vitest, per `/test`)

- New `tests/components/ActivityChips.spec.ts`: duration chip has the clock icon; one chip per category with its icon and an `sr-only` name; unknown category shows the written name; no categories renders only the duration; `flush` class.
- `tests/pages/ActivitiesListPage.spec.ts`: collapsed card shows the title but not the description, chips, edit or delete; the toggle sets `aria-expanded` and its label flips; expanding shows description, `ActivityChips` (props: duration, categories), and delete/edit; collapsing resets. Update the existing edit/delete tests to expand first; rename the stale "...and stress range" test.
- `tests/components/SuggestionList.spec.ts`: adjust only if it asserts on the old `category` prop.

## Accessibility checklist (per `/accessibility`)

Icon button has a Dutch `aria-label` with the title, `aria-expanded`, 44px target, `:focus-visible` (from `IconButton`); icons `aria-hidden`; state not conveyed by colour alone (icon swaps); no motion added; legible in calm, warm and playful.

## Verification

- `cd frontend && npm run lint:check && npx vue-tsc --noEmit && npx vitest run`, then `npm run build` (CI parity).
- `/run`: open Mijn lijst with a base activity and an own activity; collapsed = title + icon only; expand shows description, icon pills (time + category icons), edit (own only) and delete; check all three themes, keyboard tab/Enter/Space, and 200% zoom.

## Open points for review

1. **Tap target.** Only the icon button toggles, as requested. Making the whole title row tappable is easy to add later if you want a bigger target.
2. **Commit.** On `development`, you commit yourself. I'll offer a message when we're done.
