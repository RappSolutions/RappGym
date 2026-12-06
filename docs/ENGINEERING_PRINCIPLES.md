# Engineering principles (non-negotiable)

These apply to every change, however small. When a request conflicts with a principle,
stop and raise the conflict before building. Do not resolve it silently.

## 1. Root cause, not patches
- Fix the cause, not the symptom. A fix that only makes one screen work while the model stays wrong is not accepted.
- Before fixing, state the cause in one sentence and name every place affected (grep the identifier, not only the reported screen).
- If the correct fix is larger than the request, say so with the scope and stop for a decision. Do not ship the small patch "for now".
- Example of what NOT to do (real history): category colour looked up by translated name → fixed in one screen, broke in others. Correct fix: key on category_id everywhere.

## 2. Normalized relational model
- Third normal form by default. Real foreign keys with explicit ON DELETE (RESTRICT unless there is a stated reason), CHECK constraints, UNIQUE constraints, NOT NULL where the domain requires it.
- No denormalized text fields, no JSON blobs for relational data, no enums in code for values the user or admin can change.
- Identity is always the key (id / FK), never a display name or translated label.
- Lookups (categories, equipment, languages, tiers) are tables. Translations are rows with composite PK (parent_id, language_code).
- Allowed snapshots are explicit and documented: log_entries.code / exercise_name / reps_unit / exercise_rating are copied at completion time,
  so later edits of the exercise catalogue do not change history.
- Every schema change updates supabase/schema.puml and the README Mermaid model in the same round.

## 3. No hard-coded values
Decide where a value belongs:

| Kind of value | Lives in |
|---|---|
| Domain data the user/admin edits (exercises, categories, equipment, locations, languages, tiers) | Database |
| Tunables a developer adjusts (defaults, steps, windows, TTLs, brand colours) | `src/config/app-config.ts`, one line + English `//` comment each |
| AI model catalogue, prices and active model per purpose | Database; `app-config.ts` keeps seed/defaults only |
| UI text | `src/locales/{lang}.json` via i18n keys |
| Credentials / signing keys | Secrets, never in repo |
| Truly fixed facts (ISO formats, protocol constants) | Code constant, named, in one place |

No magic numbers in components. No inline sv/en string pairs. No code-keyed lists of exercises, categories or languages.

## 4. Plans and facts are separate
- Plans/proposals/drafts: `workouts` (not completed) + `workout_exercises`.
- Facts: `log_entries` (status completed only) + `workouts.completed_at`.
- Facts are never rewritten by the system: no catalogue edit, migration, formula change or backfill may alter recorded facts
  (NULL means "not recorded", never inferred later).
- The user may correct their own facts explicitly (a typo during training is still a typo). Correction is a deliberate edit of
  that row by its owner, never a side effect of another change.
- Deleting a fact never deletes a plan, and deleting a plan never deletes facts.
- Statistics, exports, AI context and prefills read facts only.

## 5. Deletion
- Every delete requires explicit confirmation (shared ConfirmHost).
- Prefer deactivation (`is_active = false`) when the row is referenced by history.

## 6. Dates
- ISO 8601 everywhere: `YYYY-MM-DD`, weeks ISO (Monday start). Storage, exports, filenames and display.
- Storage and exchange stay ISO permanently. Locale-specific display is an open question, not decided; do not introduce it without an owner decision.

## 7. Language
- Code, comments, commit messages, docs, DB identifiers: English.
- UI: i18n keys; English is the base content language in DB parents; sv.json types the keys.
- Adding a language must not require code edits beyond the locale JSON and a `languages` row.

## 8. One implementation per job
- Never duplicate code, forms, dialogs, drawers or views. Extend or parameterize the existing one.
- If duplication seems necessary, reconsider. If it is still necessary, state why in the round summary and in DECISIONS.md.

## 9. UI conventions
- High information density. Long lists grouped by category/group and collapsed by default.
- No loud primary buttons everywhere; one primary action per context.
- Reuse the same drawer/dialog pattern (e.g. WorkoutEditDrawer, LocationEquipmentEditor, EffortRuler, Stopwatch, ConfirmHost).
- During training: the primary action of the moment is the largest, easiest target in its row, reachable with one thumb,
  never shrunk by surrounding content, with destructive actions kept away from it. Tired users miss small targets.
- Linear and circuit mode both get every feature unless it is inherently mode-specific.
- Row actions live in one trailing "..." overflow menu.
- Components grouped by domain folder, not by widget type.

## 10. Security
- RLS on every table with personal data; owner-scoped by default.
- Public data only through projection RPCs, never anon table access.
- AI calls only on explicit user action, server-side, quota-checked before the call.

## 11. Tests and verification
- Domain logic lives in pure modules in `src/lib` with Vitest tests.
- Each round reports: typecheck, test count, whether browser verification (Playwright) was run.
