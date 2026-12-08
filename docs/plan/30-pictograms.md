# Plan 30: pictograms instead of text buttons

Issue: #127 · Branch: `feat/pictograms` · ADRs read: none govern this area (ADR-012 covers menu structure, which does not change; only icons are added next to existing labels)

## Context

Unwind's users are often depleted, and reading/typing is friction (review panel, ADR-006 notes). A pictogram family (batch 1 + 2, in the "Unwind" claude.ai design artifact, `project/pictograms/`) is ready. This brings it into the Vue frontend so common actions are recognisable at a glance, without losing screen-reader labels. Frontend only: no backend, no migrations.

## Approach (why)

- **Per-file icon components**, same as today (`frontend/src/components/icons/*.vue`, props `size`, `strokeWidth`, `aria-hidden`). Keeps the convention and import style. Old 16px-viewBox icons are replaced in place (same filename, new 24px path data) where a redrawn version exists, so existing imports keep working and no dead icons remain.
- **One shared `IconButton.vue`** instead of ad-hoc `.uw-swipe-actions__icon` / `.uw-feedback-option` variants: required `label` prop → `aria-label` (enforced by TypeScript), 44px round target, `:focus-visible` ring, variants soft (chip bg), primary, ghost. The existing bespoke classes (swipe actions, feedback option) are already tuned and stay; `IconButton` is used for new swaps.
- **Labels come from `nl.json`.** Reuse existing keys (`activity.skip`, `suggest.retry`, `filter.clear`, ...); add keys only where nothing fits. The artifact's labels are a fallback, not the source.
- **Icon-only vs. caption:** icon-only for familiar actions (add, edit, delete, back, forward, chevrons, retry, clear filters, later, save). Icon + existing short label for the less conventional ones (generate = sprout, do now, done = flag, regenerate) so nobody has to learn a symbol blind. Captions are easy to drop later.

## Icon mapping

| Artifact icon | Component | Used in |
|---|---|---|
| select, cancel, add, delete, chat, filter, menu | `CheckIcon`, `CloseIcon`, `PlusIcon`, `TrashIcon`, `ChatBubbleIcon`, `FilterIcon`, `MenuLinesIcon` (redraw in place) | ActivityCard, ActionSheet, SuggestFilters, UserMenu, ... |
| back, forward, chevron-left/up/down | `BackIcon`, `ForwardIcon`, `ChevronUpIcon`, `ChevronDownIcon` (redraw); header back uses chevron-left | PageHeader, StepActions, SuggestionAccepted, StatsPage, feedbackSigns |
| save, edit, show, works, doesnt-work | new `SaveIcon`, `EditIcon`, `ShowIcon`, `WorksIcon`, `DoesntWorkIcon` | ChatPage save-to-list, ActivitiesListPage edit, StatsPage lists |
| retry (also reload), suggest-3-more (also regenerate), generate, do-now, done, clear-filters, later | new `RetryIcon`, `RegenerateIcon`, `GenerateIcon`, `DoNowIcon`, `DoneIcon`, `ClearFiltersIcon`, `LaterIcon` | StateError, QuickSuggest/SuggestFromList, ChatPage, SuggestFilters, UpdateToast |
| hoofd, handen, hart | replace `HeadIcon`, `HandsIcon`, `HeartIcon` | CounterbalancePage, SuggestFilters category pills |
| stress/wave-1..5 | new `StressWaveIcon` (prop `level` 1-5, 2.0 stroke) | StressLevelPicker |
| menu: my-list, here-and-now, ai-suggestions, insights, account | `icons/menu/*` as needed | UserMenu links (18px, left of the label; labels stay) |

**Insights page (added during chunk 6):** `WorksIcon` before "Werkt goed", `DoesntWorkIcon` before "Werkt minder". `ShowIcon` is kept as deliberate dead code (commented in the file) until the activity list page is updated.

**Not touched:** `HomeIcon`, `WaveIcon` (feedback "hetzelfde"; unrelated to the stress waves), anything in the "stays text" list (login, create account, log out, memory consent, welcome dismiss, delete account).
**Dropped from the design:** the 8 interest categories, the coil stress variant, and artifact menu items with no counterpart in `UserMenu` (stress, balans, privacy, logout, delete-account, dark/light).

**Source SVGs:** the artifact's `project/pictograms/` folder (fetch with the Artifact tool; copy the path data). Notes: `doesnt-work` is `works` flipped vertically; `retry` is `suggest-3-more` without the dots, mirrored; `categories/handen` uses an inner scale transform and 1.5 stroke (the only one off the 24px/1.8 convention, check at small size); stress waves are ~150-point polylines, so store one path string per level.

## Chunks

Each chunk: code + tests, run the suite, small enough to review.

1. **Icon foundation.** Redraw existing icon components to the 24px paths; add the new icon components; add `IconButton.vue` (+ CSS in `assets/base.css` beside `.uw-text-button`); `tests/components/IconButton.spec.ts` (label → aria-label, emits click, disabled, variant classes, 44px class).
2. **Core loop and lists.** done, retry (StateError), regenerate/generate/do-now (QuickSuggestPage, SuggestFromListPage), save-to-list (ChatPage), add/edit/delete (ActivitiesListPage, ActivityFormPage, ConfirmDeleteButton), clear filters, later/reload (UpdateToast). Update the specs that assert on button text.
3. **Navigation.** back/forward (PageHeader, StepActions, SuggestionAccepted; WelcomeCard stays text), show more/less (StatsPage).
4. **Stress picker.** `StressLevelPicker` renders `StressWaveIcon` per level; keeps `aria-pressed` and `aria-label="stress.level"` with the number; "laag/hoog" labels stay. Selected state = existing primary fill (not colour alone: also the thicker pill). Check legibility of waves 4-5 at ~28px in calm/warm/playful.
5. **Menu + categories.** Icons beside `UserMenu` link labels (`aria-hidden`), `MenuLinesIcon` redraw; category icons in SuggestFilters pills and CounterbalancePage. Map menu icons by the `to` route in `menuGroups`.
6. **Wrap-up.** Remove unused icon files, delete leftover `.uw-text-button` usages that are now dead (keep the class if still used), update `.claude/project_status.md`.
   *(Done 2026-12-07: header buttons raised to 44px, project status updated.)*

## Accessibility checklist (per `/accessibility`)

Every icon-only control has a Dutch `aria-label`; icons are `aria-hidden`; 44px targets with ≥8px gap; visible `:focus-visible`; selected/unselected never by colour alone; contrast ≥3:1 for glyphs in all three themes; no motion added; toggles keep `aria-pressed` / `aria-expanded` (show more/less, menu).

## Verification

- `cd frontend && npm run lint:check && npx vue-tsc --noEmit && npx vitest run` (CI parity) and `npm run build`.
- Run the app (`/run`) and walk: suggest loop, "Voor hier en nu", stress picker, list page (add/edit/delete), stats, menu, filters, update toast, offline pill; in calm, warm and playful; 200% zoom; keyboard-only tab through icon buttons.
- Screen-reader spot check: each icon button announces its Dutch label (and `aria-pressed` state).

## Open points for review

1. **Caption policy** above (icon + label for generate / do now / done / regenerate).
2. **Menu icons only for existing items.** The artifact's grouped Account tab is not adopted.
