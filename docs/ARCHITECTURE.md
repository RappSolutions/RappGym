# RappGym – Architecture

Read PURPOSE.md first, then ENGINEERING_PRINCIPLES.md. This file describes how the system is built.
Decisions with their reasons are in DECISIONS.md.

## Runtime
- TanStack Start (React 19, Vite 7) on an edge runtime. File-based routes in `src/routes/`.
- Lovable Cloud: PostgreSQL with RLS, Auth (Google + Microsoft OAuth only), Storage (private buckets).
- Reads: browser client + React Query under the `_authenticated` layout (ssr: false).
- Writes needing privilege, AI, Stripe, email: server functions `src/lib/*.functions.ts` and `*.server.ts`.
- AI: server-only `src/lib/ai/provider.server.ts` resolves DB model/provider selection; Lovable Gateway SDK or Microsoft Foundry OpenAI-compatible API, never automatic fallback.
- Two hosts, one codebase: rappgym.com = public marketing (SSR), rappgym.app = the app (`src/lib/site-host.ts`).

## Code layout
| Path | Responsibility |
|---|---|
| `src/routes/` | Pages. English URLs; legacy Swedish URLs only redirect |
| `src/components/{workout,exercises,settings,stats,shared,dotcom}/` | UI grouped by domain |
| `src/components/ui/` | shadcn primitives only |
| `src/lib/` | Pure domain logic (tested), queries, server functions |
| `src/config/app-config.ts` | All developer tunables |
| `src/locales/` | UI text per language |
| `drizzle/migrations/` | Schema source of truth (managed through Lovable) |
| `supabase/schema.puml` | Reviewed data model, kept in sync with migrations |

## Domains (bounded contexts)

### 1. Catalogue (shared, admin-owned)
`exercises`, `exercise_categories`, `exercise_equipment`, translations, `languages`.
- Exercise code = category.code_prefix || code_number (trigger). Write code_number only.
- English in parent columns; other languages in `*_translations` (composite PK, FK to parent CASCADE and to `languages`).
- Exercises referenced by history are deactivated, not deleted.
- Users propose via `exercise_suggestions`; proposals never write `exercises`.

### 2. Locations
`gyms`, `gym_equipment(gym_id, equipment_id, max_load_kg)`.
- Exercise available at location ⇔ it needs no equipment or the location has that equipment (`exercisesAtLocation`).
- One shared default location gets every equipment row automatically.
- Private locations: supporters only (RLS). Selected location in localStorage.

### 3. Planning (proposals)
`workouts` (not completed) + `workout_exercises(phase, sort_order, target_*)`.
- Sources: own builder, AI acceptance (`ai_history_id`, idempotent), copy (`source_workout_id`), spontaneous.
- Editable freely until completed.

### 4. Execution and facts
`log_entries` (completed only) + `workouts.started_at/completed_at`.
- One runner component (CircuitRunner) for both modes: linear (all sets of one exercise, then next) and circuit (one set per exercise per lap). Lap/set ordinals recorded, never inferred backwards.
- Snapshot columns copied by trigger at insert; catalogue edits affect planned rows only. The owner can correct own log rows explicitly.
- Derived values (tonnage, duration, PRs, summaries, KPIs) are computed on the fly by pure modules, never stored.
- Client-only drafts (runner cursor, stopwatch) live in localStorage until confirmed; a running clock never writes facts.

### 5. AI
`ai_providers`, `ai_models`, `ai_active_models`, `training_ai_history` (insert-only for users), `training_goals`, `training_profiles`, `user_exercise_preferences`.
- Explicit request only, server-side, quota checked first via `ai_quota_status()`.
- User data passed as untrusted context. Computed facts kept separate from AI advice.
- Vetoes (rating 1) filtered server-side, not by prompt.
- Catalogue reads use authenticated RLS; only the admin-only `set_active_ai_model` RPC switches global purpose selection. Request overrides are server-validated.
- New history records the model FK and generation-time price calculation; legacy history is never backfilled. Foundry text/images share endpoint/key secrets.

### 6. Account, access and billing
`user_roles`, `user_consents`, `ai_tiers`, `user_ai_quotas`, `user_memberships`, `billing_accounts`, `billing_subscriptions`, `admin_user_views`, `admin_notification_events`.
- Roles: admin | user. Supporter is derived from membership/subscription, never a role or profile flag.
- Identity = auth UUID, never email.
- Admin user view: read-only, session-scoped RLS, audited.
- Account deletion: one privileged erasure helper, transactional for private data.

### 7. Internationalization
- UI: i18next keys, locales auto-registered via `import.meta.glob`; metadata from `languages` (via `public_languages()` RPC).
- Content: relational translations with English fallback.

## Cross-cutting
- Dates: ISO 8601. Weeks: ISO, Monday start.
- Shared UI components per job (see ENGINEERING_PRINCIPLES.md §8 and `src/components/AGENTS.md`).
- Exports (PDF, Excel) read facts only, built by pure `workout-export.ts` / `log-report.ts`.
