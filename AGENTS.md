<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Gym log app
- Home-screen support is manifest-only (no app-shell service worker); reuse StartupSplash for hydration/session/route waiting and derive public install icons from the shared logo, so startup remains consistent without stale preview caches.
- Split explicit single-kg suggested loads into numeric load and preserved note advice at acceptance/editing boundaries, never retroactively reinterpret completed history.
- Use the shared ISO log date picker with an interactive Shadcn calendar inside the drawer, so selecting dates is independent of native browser picker support.
- Keep AI analysis/planning/history on the dedicated authenticated AI route; shared navigation provides access without crowding dashboard or statistics.
- Progress exercise selection uses searchable, database-derived category groups; proposal deletion removes the plan (workout_exercises) and preserves completed work and AI history.
- Keep OAuth methods in a tested shared auth-provider module; sign-in lives only on "/" (/auth redirects), so restrictions stay consistent.
- Generate training insights only on an explicit request through an authenticated server function, with user-scoped reads and server-only streamed AI Gateway Responses calls; keep computed facts separate from AI advice to protect log accuracy and avoid automatic billing.
- Validate custom training requests and normalize multi-workout plans in a shared pure module; scope cached results by request, language and gym to avoid showing another plan as the current answer.
- Plans live in workout_exercises, facts in log_entries (completed only); finishing sets workouts.completed_at and keeps the plan, so plan-vs-actual stays comparable.
- Persist successful AI requests and full answers server-side in owner-scoped training_ai_history; shared history reads restore answers across pages, and unique history/workout/exercise links make individual and bulk acceptance idempotent without overwriting completed work.
- Store optional training background in owner-scoped training_profiles, separate from OAuth identity and existing goals; always pass the validated profile (incl. pace) to explicit AI calls as untrusted user-reported context, so sensitive profile data stays private by default.
- Derive approximate age at request time from profile birth year and request date; never infer birth year from legacy age because the birthday is unknown.
- Exercises, categories and gyms come only from the database (exercises/gyms tables), never from code constants — the user edits them in the app.
- Data is read client-side via the browser client + React Query under the `_authenticated` layout (ssr: false); RLS scopes log entries per user.
- Selected gym is stored in localStorage (`src/lib/gym.ts`); exercise availability per gym is defined below via gym_equipment; no selected gym shows every exercise.
- Store exercise illustrations and localized field values on each database exercise; never use a code-keyed exercise bank in application code, so edits and new exercises remain data-driven.
- UI texts are i18next keys in src/locales/{lang}.json (sv source/fallback) typed from sv.json and read via useLanguage().t or i18n.getFixedT on the server; never inline sv/en pairs, so languages can be added without touching components.
- Use the shared language context for Swedish/English UI and browser language persistence; preserve original user notes and exercise fields while storing translations separately.
- Language selection uses the LanguagePicker/LanguageMenuSub dropdown (flag image + native name per supportedLanguages), so new languages need no layout change.
- Derive progress charts client-side through the shared progress aggregation module; compare weights per exercise and sum repeat counts per date so unrelated exercises and text loads are never mixed into weight trends.

- Keep app branding in shared global CSS tokens and the shared masthead, which links to Home from every page; all content routes inherit the same visual frame so changes stay consistent across pages.
- Render masthead stripes in a bounded right-edge CSS layer to avoid cover-image cropping; resolve app subtitles from canonical routes and pass public subtitles to PublicFrame.
- Category surfaces use shared data-category themes with separate fill, ink, on-fill and chart tokens; this keeps category accents consistent, text legible on bright fills and charts readable on white.
- Sort rows within displayed workout dates by recording timestamp ascending without changing the newest-first shared log query, so latest-set prefills remain correct.
- Derive the Home logo and favicon from the same logo artwork; use only the circular badge for the favicon so it stays legible at browser-tab sizes.
- Use canonical English file routes for app navigation and retain legacy Swedish routes only as redirects, preserving exercise codes and workout filters so existing bookmarks continue working.
- AI plans carry an optional startDate in the validated request and use the plan's chosen location (name/description as untrusted context); an exercise is available when it needs no equipment or the location has it in gym_equipment (exercisesAtLocation, src/lib/exercise-locations.ts; exercise_locations deprecated).
- Location photo scans run only on explicit request via an authenticated server function; AI-matched exercises reduce to their equipment and only toggle gym_equipment (plus a description note), so locations never store per-exercise links.
- log_entries.exercise_id is the real FK to exercises (ON DELETE RESTRICT); DB triggers fill it from code on insert and cascade code renames to log rows, so renames never orphan history.
- Exercises used by any log row are hidden via exercises.is_active=false instead of deleted; Train, AI planning and photo scans offer active exercises only.
- Exercise pictures live in the private exercise-images storage bucket as "storage:<path>" refs resolved to signed URLs; AI pictures are generated only on explicit click via an authenticated server function.
- Planned workouts (AI or own, workout_exercises) live on the Train page with circuit mode logging one completed set per exercise per lap; the Log page shows completed history only, keeping facts separate from plans.
- Exercise bank: all read, admin (user_roles) writes; one CircuitRunner with circuit toggle.
- Admin inspection retains actor auth; session-scoped RLS selects the target, blocks writes, and audits start/end. Future write support needs explicit capabilities and operation audits.
- Preserve queries on view bootstrap/navigation; pending loaders can reject.

- Exercises, categories and equipment store English in base columns and other languages in `translations` jsonb keyed by ISO 639-1; read via `translated`/`localizeExercise`/`refName` so a new language needs only data + a locale file.
- Keep effort selection in the shared EffortRuler as five integer radio zones over a token-defined colour band; confirmation buttons show the localized selection so duplicate scale labels are unnecessary.
- Log workout actions reuse WorkoutSummary by workout ID, including read-only viewing; this keeps historical and completion statistics on the same completed-fact calculation.

- Public English catalogue uses a projection-only database RPC and anonymous signed images for active shared exercises; personal exercise browsing remains under /exercise-bank, while /exercises is public, preventing duplicate route paths and personal-data exposure.
- The shared default location automatically gains each database equipment row; ordinary users list only that location and their own, and private-location writes require dated supporter access enforced by RLS.

- User-view bootstrap runs only inside the authenticated layout; public pages SSR their content without waiting for browser auth, while identity changes remount the Outlet.
- Complimentary access reuses dated manual memberships with a nullable payment reference and separate note; the admin RPC enforces authority and inclusive expiry, without changing Stripe subscriptions.
- Avatar menu: one merged account+profile dialog (consent status links /privacy) and one contact dialog opening suggestions; policy text only on /privacy.
- Linear (non-circuit) runner shows one blip per exercise (empty/pie/✓) plus a Set menu; circuit shows per-set blips plus a Lap menu; the menu sits in the title row when there is one phase, to save vertical space.
- Plan drag-and-drop uses pointerWithin (fallback closestCenter); passing a phase header upwards drops into the previous phase, matching the live sort preview.
- Phone landscape uses the `phone-landscape` custom variant (landscape and max-height 500px), so desktop layouts stay unchanged.
