# Decision log

Each entry: **what** was decided – **why**. Grouped by domain; newest at the bottom of each group.
Add or change an entry in the same round as the code. Never delete an entry silently; mark it `SUPERSEDED (YYYY-MM-DD): …`.
This file replaces the rule lists that used to live in AGENTS.md, src/lib/AGENTS.md, src/components/AGENTS.md and supabase/AGENTS.md.
Every rule from those files is kept below; rules contradicted by the current code are corrected (see the doc corrections list).

## 1. Data model and facts
- Plans live in `workout_exercises`, facts in `log_entries` (CHECK status = 'completed'); finishing sets `workouts.completed_at` and keeps the plan – plan vs actual stays comparable.
- `log_entries.exercise_id` is a real FK to `exercises` (ON DELETE RESTRICT); a trigger fills it from `code` on insert – history cannot be orphaned.
- `log_entries` snapshots code, exercise_name, reps_unit and (from `user_exercise_preferences`, default 3) exercise_rating by trigger at insert. Catalogue edits never change these rows. Read model: recorded code vs current code – history reflects what was done.
- Planned rows (`workout_exercises`) reference exercises by FK only and therefore always show the current exercise; no rename cascade exists or is needed.
- The owner can correct their own log rows explicitly (LogSheet edit) – a typo during training is still a typo; the system itself never rewrites facts.
- Exercises referenced by any log row are hidden with `exercises.is_active = false` instead of deleted; Train, AI planning and photo scans offer active exercises only.
- `log_entries.effort` (1–5, default 3 in the UI) is set via the shared EffortRuler above every set confirm; NULL = not recorded, legacy rows never backfilled.
- Runner completion records lap and set ordinals; inferred historical positions are never backfilled (legacy NULL; inferred laps shown as ≈ in Log).
- Explicit single-kg suggested loads are split into numeric load and preserved note advice at acceptance/editing boundaries; completed history is never reinterpreted.
- Deleting a planned workout removes its plan (`workout_exercises`) and keeps completed work and AI history.
- Removing a workout in Log deletes only its log rows; a workout that has a plan returns to planned state (`started_at`/`completed_at` = NULL). Only a workout without plan rows is deleted.
- Workout name/date edits go through pure `workoutDetailsPatch`; `scheduled_date` changes only on unfinished workouts – completed dates and log dates are facts.
- Derived values (tonnage, duration, PRs, summaries, KPIs) are computed on the fly by pure modules, never stored – formula changes never need data migrations.
- `supabase/schema.puml` and the README Mermaid model are updated with every schema migration; they are the reviewed data-model documentation.

## 2. Exercise catalogue
- Exercises, categories, equipment and locations come only from the database, never from code constants or a code-keyed exercise bank – the admin edits them in the app.
- Categories (name, code_prefix, color) and equipment are FK lookup tables, read via `EXERCISE_SELECT` / `normalizeExercise` in `src/lib/exercise-refs.ts`.
- `exercises.code` is derived by trigger (category.code_prefix || code_number, UNIQUE(category_id, code_number)); write `code_number` only – admins own the vocabulary.
- Category colour = `exercise_categories.color` (CHECK hex), themed via `hexCategoryCss` fill/ink/on/chart variables; no cat-N tokens.
- The UI keys categories on `category_id` (`categoriesOf` → {id, name, color}); names are localized at render only – translated names as keys broke grouping and colours.
- Exercise bank: everyone signed in reads, admins (`user_roles`) write. One shared admin form (ExerciseForm) returns normalized FK joins.
- Exercise pictures live in the private `exercise-images` bucket as `storage:<path>` refs resolved to signed URLs; AI pictures are generated only on explicit click via an authenticated server function.
- Exercise suggestions live in their own owner-scoped table with category/equipment FKs; the shared dialog never writes `exercises`, and email is sent only after persistence on explicit submission.
- Exercise name-from-URL lookup is shared by both forms, authenticated and bounded: validate public destinations and every redirect, preserve links before lookup, discard stale responses – external titles never overwrite newer edits. Arbitrary hosts admin-only; others YouTube only.
- Exercise browsing reuses ExerciseDetails and the fixed-exercise ProgressOverview; history uses FK identity and recorded units.

## 3. Locations and equipment
- Availability: an exercise is available at a location when it needs no equipment or the location has that equipment in `gym_equipment` (`exercisesAtLocation`, `src/lib/exercise-locations.ts`). `exercise_locations` is deprecated.
- The shared default location automatically gains each new equipment row. Ordinary users list only the default location and their own; private-location writes require dated supporter access, enforced by RLS.
- Selected location is stored in localStorage (`src/lib/gym.ts`); no selection shows every exercise.
- Active location is a header chip beside the avatar (ProfileMenu), always visible.
- Location equipment is edited by the shared LocationEquipmentEditor (flat, locale-sorted multi-column checklist with all/none and photo scan; not grouped by category because one equipment serves several categories, e.g. kettlebell in Power and Pull) in Settings and in a nested drawer from the location chip; access via pure `canEditLocationEquipment` (default location = admin, else creator only).
- Supporters can create a location directly from the location drawer; it is selected automatically.
- Location photo scans run only on explicit request via an authenticated server function; AI-matched exercises reduce to their equipment and only toggle `gym_equipment` (plus a description note) – locations never store per-exercise links.

## 4. Planning
- Planned workouts (own, AI, copied, spontaneous) live on the Train page; Log shows completed history only.
- Copy ("Plan again") creates a new workout with new name, date, location and circuit setting; `source_workout_id` keeps the origin; phases preserved.
- WorkoutBuilder and ExercisePickList share one category/equipment selector and pure FK-based grouping of the location-filtered exercises; categories collapsed by default, no search.
- Spontaneous start writes only a workout and plan rows; spontaneous exercises always get 1 planned set (`defaultPlannedSets`).

## 5. Execution (runner)
- One runner (CircuitRunner) for both modes: linear (one blip per exercise + Set menu) and circuit (one blip per set + Lap menu). Both modes are first-class.
- The authenticated layout owns one URL-driven runner; tab-scoped recovery keeps cursor, temporary skips, input targets and lap timing – auth remounts do not reset training.
- Transitions use pure `nextRunnerStep`: finish pending work in the current lap, then phase, then workout; only completed facts close scopes – out-of-order navigation cannot hide unfinished sets.
- Lap estimates extrapolate within the same phase only, with one-minute rests; spontaneous workouts have no remaining-time estimate.
- Drag-and-drop drops follow the live preview. Phone landscape uses the `phone-landscape` variant (full-width image); desktop unchanged.
- Timed exercises (reps_unit sec/min) show the shared Stopwatch in LogSheet and CircuitRunner. Elapsed > 0 locks the value field; only the confirm button persists – a running clock never writes facts.
- Stopwatch shows tenths, stores whole seconds (minutes floored with `minuteGraceSeconds`). Drafts persist per user/workout/row/set in localStorage, survive drawer close and reload, cleared on confirm/reset, cleaned after 24 h. Wake lock in `src/hooks/use-wake-lock.ts`.
- Workout completion summary is derived by pure `src/lib/workout-summary.ts` from completed rows (PR = max kg above earlier history, first-time exercises excluded) and shown after finishWorkout. Log reuses the same WorkoutSummary by workout ID, including read-only.
- Log date selection uses the shared ISO LogDatePicker with an interactive shadcn calendar inside the drawer – independent of native picker support.
- Within a displayed workout date, rows sort by recording timestamp ascending without changing the newest-first shared query – latest-set prefills stay correct.

## 6. Statistics and exports
- Home dashboard numbers come from pure, tested `src/lib/dashboard.ts`. KPIs: workouts this week, avg/week (4 weeks), since last workout, week streak, volume (30 d), active exercises.
- Home statistics lead with the tonnage chart (day / ISO week / kg per min) from pure series functions in `src/lib/tonnage.ts`; charts and exports share one formula.
- Tonnage and duration are derived by `src/lib/tonnage.ts`: duration subtracts the first timed row, uses `completed_at` when present, otherwise adds the last timed row (a lone timed row counts once).
- Progress charts are derived client-side by the shared progress module: weights compared per exercise, repeat counts summed per date – unrelated exercises and text loads are never mixed.
- Progress exercise selection is searchable, grouped by database categories.
- Workout PDF and log Excel share pure `src/lib/workout-export.ts` (jspdf, SheetJS; statically imported, generated synchronously in the click so user activation survives); exports read completed facts only.
- Log Excel is a multi-sheet report (raw, workouts, ISO weeks Monday-start, weekdays, exercises, categories, locations) built by pure `src/lib/log-report.ts`.
- Logg groups workouts per ISO month (current month open, others collapsed) with a month summary of workouts, duration and tonnage (cards: in the heading, list: compact row); the Excel export requires ConfirmHost confirmation.

## 7. AI
- AI analysis/planning/history live on the dedicated authenticated AI route.
- Insights and plans only on explicit request, through an authenticated server function with user-scoped reads and server-only streamed AI Gateway calls; computed facts kept separate from AI advice.
- Quota: `ai_quota_status()` in the DB is the single source (tier → custom → block, admin unlimited, counted from saved `training_ai_history` rows per UTC month). The server checks it before any AI call; the UI only mirrors it – failed calls consume nothing.
- Successful requests and full answers are persisted in owner-scoped `training_ai_history` (insert-only for users – quota cannot be reset). Unique history/workout/exercise links make individual and bulk acceptance idempotent without overwriting completed work.
- Custom requests are validated and multi-workout plans normalized in a shared pure module; cached results scoped by request, language and location. Plans carry optional `startDate` and use the chosen location (name/description as untrusted context).
- Plan form prefills workout count, days and session length from the latest plan request; otherwise `appConfig.ai.planDefaults` (1 / 1 / 45 min).
- Plan count edits reconcile workouts ≤ days on blur by adjusting the other field; session length uses configured preset buttons only (including 120), with unsupported prefills unselected – avoid invalid combinations and unnecessary typing.
- Optional training background in owner-scoped `training_profiles`, separate from OAuth identity and goals; passed (incl. pace) to explicit AI calls as untrusted user-reported context when `use_for_ai`.
- Approximate age derived at request time from birth year; never inferred from a legacy age.
- Soft goals in owner-scoped `training_goals`, passed to AI as untrusted data.
- Per-user exercise ratings in sparse `user_exercise_preferences` (missing = normal). Rating 1 is filtered server-side before the call; 5 is mandatory in the prompt – vetoes never depend on model obedience.
- AI history context is compressed to the last 10 workout days plus latest kg per exercise/location – prompt size stays constant.
- Every AI result shows a fixed i18n disclaimer (not medical advice); AI history is a month-grouped dense list (ISO date, kind analysis/plan/custom, first line) with row actions in a trailing "…" menu.

- 2026-12-06: Explicit exception to the untouched LOVABLE block’s “Keep model calls on Lovable’s gateway”: all three app AI flows may use Microsoft Foundry through one server-only provider module alongside Lovable Gateway SDK – owner-approved own-account GPT deployments, no automatic provider fallback.
- 2026-12-06: Providers, models, prices and active text/image selection are normalized DB data with explicit ON DELETE RESTRICT FKs; app-config keeps seed/defaults only – new deployments require rows, not model-selection code changes. Lovable requests must fit a generated SDK surface contract; unsupported contracts fail explicitly.
- 2026-12-06: Catalogue is authenticated read-only; admin global changes use a role-checked RPC and request overrides are checked server-side – ordinary users cannot alter model selection.
- 2026-12-06: training_ai_history.model_id is nullable for untouched legacy rows and populated on new requests; recorded model name and cost remain generation-time facts – no backfill or recalculation.
- 2026-12-06: Image catalogue pricing is a configured USD-per-image estimate (seed 0.15 USD), not an invoice; text seed preserves the prior 1.25/10 USD-per-million estimate – owner edits provider/model prices in the catalogue.

## 8. Internationalization
- Unspecified language defaults to English via appConfig.language.default across the provider, i18next, HTML, date helper and server validators; saved choices remain unchanged.
- UI texts are i18next keys in `src/locales/{lang}.json`, typed from `sv.json`, fallback English; read via `useLanguage().t` or `i18n.getFixedT` on the server. Never inline sv/en pairs.
- UI locales register through eager `import.meta.glob`; language metadata (native name, flag) comes from the `languages` table, code badge when no flag – adding a language needs a locale file and a `languages` row, no code edits.
- Content: English on parent rows; other languages in composite-PK translation rows (`exercise_translations`, `category_translations`, `equipment_translations`) with parent CASCADE and `languages` FK. Missing or blank fields fall back to English; fallback never rewrites facts.
- Parent + translation drafts save atomically through security-invoker RPCs under parent-equivalent RLS.
- Language metadata is read only through the `public_languages()` projection RPC; the `languages` table is authenticated-only.
- AI history stores the request language as FK to `languages`. Servers validate language-code format, not a fixed enum.
- Intl formatting uses `intlLocale` and runtime `Intl.DisplayNames`.
- Language choice via LanguagePicker / LanguageMenuSub (scales to any number of languages); choice persisted in browser storage. Original user notes are never translated in place.
- Language pickers iterate public_languages() rows in sort_order, limited to languages with a locale file; locale files without a DB row are listed last (`orderLanguages`).

## 9. Auth, access and accounts
- Sign-in with Google and Microsoft only; OAuth methods in a tested shared module; sign-in only on "/" of the app host (/auth redirects).
- Data read client-side via browser client + React Query under `_authenticated` (ssr: false); RLS scopes personal data to its owner.
- Roles: admin | user (`user_roles`). Supporter is never a role: access is computed from dated records (Stripe subscription or admin-granted membership with start/end date) – it expires by itself and the payment history stays intact.
- Identity is the auth UUID, never email. Two OAuth providers with the same email are two accounts unless they share a UUID; histories are never merged by email.
- Terms consent: append-only `user_consents(user_id, terms_version)`; ConsentGate prompts when max accepted < `CURRENT_TERMS_VERSION` – bumping the constant re-prompts everyone.
- Account deletion: one privileged erasure helper after caller authorisation; cancels stored app subscriptions, erases private tables transactionally, then deletes Auth; shared exercise definitions are kept without creator IDs.
- Profile pictures: private `avatars` bucket `<uid>/avatar` (owner RLS), flagged by versioned `custom_avatar` auth metadata; fallback OAuth picture, then initials – no profile column. Uploads cropped client-side to 1:1 JPEG (`avatarOutputPx`).
- The root auth listener remounts the app only when the user id changes; same-user events only invalidate the router – saving metadata never closes open dialogs.
- User-view bootstrap runs only inside the authenticated layout; public pages SSR without waiting for browser auth; identity changes remount the Outlet.
- Preserve queries on view bootstrap/navigation; pending loaders can reject.
- Terms can be declined via a low-emphasis link; declining is not stored and offers sign-out or account erasure (existing deleteMyAccount). Billing redirects reset busy state on bfcache `pageshow` so the account dialog stays closable after returning from Stripe.

## 10. Billing
- Supporter: €4/month or €40/year, one RappGym Stripe product. Price IDs are code constants in `billing-policy.ts` (open question, see doc corrections).
- Checkout is enabled when the Stripe key exists unless `RAPPGYM_BILLING_ENABLED = "false"` (kill switch). Status syncs from Stripe per customer on read; webhook optional.
- Stripe customer mapping is separate from manual memberships and has a tier FK; access is server-derived, independent of receipt email.
- Complimentary access reuses dated manual memberships with nullable payment reference and separate note; the admin RPC enforces authority and inclusive expiry, without touching Stripe subscriptions.
- Stripe return URLs use fixed APP_ORIGIN, never the request Host.

## 11. Admin
- Admin user view: read-only inspection retaining the admin identity; session-scoped RLS selects the target, blocks writes, and audits start/end. Future write support needs explicit capabilities and per-operation audit.
- Admin notifications (new user, first workout, AI request, quota used up) go to gym@rappsol.com + admin emails via server-only `notifyAdmins`; `admin_notification_events` UNIQUE(user, type, key) claims each event once; mails carry only name/email/count – no duplicates, no health data.

## 12. Contact and email
- Contact messages are stored before Elastic Email delivery; server-only helper, fixed recipient/sender, auth-derived Reply-To; saved-but-not-sent is reported honestly on failure.
- Avatar menu: one merged account+profile dialog (consent status links /privacy) and one contact dialog that also opens suggestions; policy text only on /privacy.

## 13. Public site, SEO and shell
- One codebase, two hosts: `src/lib/site-host.ts` lists marketing hosts (rappgym.com); root beforeLoad puts `site` in router context; "/" renders MarketingHome on .com and sign-in elsewhere; AppEntryLink always points to APP_ORIGIN.
- Public pages (about, exercises, features, membership, privacy) use `redirectPublicToMarketing`: only rappgym.app hosts 301 to MARKETING_ORIGIN; previews still serve them.
- In-app links to public pages open MARKETING_ORIGIN in a new tab; no app-side duplicates.
- Public English catalogue `/exercises` uses a projection-only RPC and anonymous signed images (300 s) for active shared exercises; personal browsing is `/exercise-bank`.
- Sitemap is router-derived with required `staticData.sitemap` decisions; private subtrees excluded; lastmod omitted without authoritative timestamps.
- Canonical English file routes; legacy Swedish routes only redirect, preserving exercise codes and filters.
- Home-screen support is manifest-only (no service worker); install icons derive from the shared logo.
- All loading phases hold one root StartupOverlay via `useSplashHold` / StartupSplash with a short handoff grace – one continuous splash.
- Branding in shared CSS tokens and one shared masthead linking to Home; masthead stripes in a bounded right-edge layer; app subtitles from canonical routes, public subtitles passed to PublicFrame.
- Home logo and favicon derive from the same artwork; favicon uses only the circular badge.

## 14. UI components
- Components grouped by domain folder (dotcom, workout, exercises, settings, stats, shared), never by widget type.
- Row actions live only in one trailing "..." overflow menu beside the row title.
- Shared components per job: WorkoutEditDrawer (planned cards and Log; date field only when unfinished), LocationEquipmentEditor, EffortRuler (five integer zones on a token colour band; confirm buttons show the localized selection), Stopwatch, ConfirmHost, LogDatePicker, WorkoutSummary.
- Nested drawers instead of navigating away (e.g. location equipment from the location drawer).
- A "+" icon marks create actions only, never save/update. Expanding Mina mål or Statistics scrolls the section into view (shared hook).

## 15. Configuration
- All developer tunables live in `src/config/app-config.ts`, one line each with an English `//` comment; brand palette in `appConfig.brand.colors`, derived defaults reference it.
