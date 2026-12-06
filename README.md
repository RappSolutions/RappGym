# ![logo](./src/assets/RappGym_64.png) RappGym

A mobile-first training log for a home gym (Gymstick HomeGym 3.0 and other locations). Browse illustrated exercise instructions, plan workouts (yourself or with AI), run them linear or as circuits, log every set and follow your progress over time.

Live: https://rappgym.app

## Features

- **Exercise bank:** stored in the database and edited in the app (codes such as `LE6`, `PU1`), with categories, illustrations, text in every configured language and per-location availability.
- **Train:** planned workouts (own or AI) with a guided runner to run them linear or as circuits. Linear mode completes all sets of one exercise before the next; circuit mode logs one completed set per exercise per lap. You can adjust loads during the workout.
- **Log:** completed facts only, grouped per workout with ISO dates and weekday. "Plan again" copies a workout with a new name, date, location and circuit setting.
- **Statistics:** weight and set trends per exercise, filtered by location and period. Planned work is never counted.
- **AI:** analysis and structured workout planning through Lovable AI or Microsoft Foundry, on explicit request only. It keeps a persistent history and uses finite per-user quotas.
- **Home:** dashboard with key figures, the ongoing or today's workout, and soft goals.
- **Access:** sign in with Google or Microsoft only. A global admin manages exercises, locations and users. Everyone else is a normal user who sees only their own data.
- **Admin user view:** view an ordinary user's app read-only, retaining the admin identity. A persistent banner ends the view; session-scoped database rules block writes and audit start/end. Future support writes require explicit capabilities and operation-level auditing.

## Principles

- Plans (`workout_exercises`) and completed facts (`log_entries`) live in separate tables. Completed history is never rewritten retroactively.
- Every delete requires confirmation.
- Dates are always ISO 8601 (`YYYY-MM-DD`).
- The relational model is normalized and uses real foreign keys. Row-level security scopes personal data to its owner.

## Tech stack

- TanStack Start (React 19, Vite 7) running on an edge runtime
- Tailwind CSS v4 with semantic design tokens in `src/styles.css`
- PostgreSQL with row-level security, auth and storage on Lovable Cloud
- React Query for client-side data reads
- Server-only Lovable AI Gateway SDK / Microsoft Foundry provider for insights, photo scans and exercise pictures
- Vitest for tests of the pure domain modules in `src/lib`

## Getting started

```sh
bun install
bun run dev        # http://localhost:8080
bunx vitest run    # run the test suite
```

| Path | Contents |
| --- | --- |
| `src/routes/` | Pages. English URLs; legacy Swedish URLs redirect. |
| `src/components/{workout,exercises,settings,stats,shared}/` | App components grouped by domain |
| `src/components/dotcom/` | Public rappgym.com pages (landing, PublicFrame) |
| `src/lib/` | Pure domain logic, queries and server functions (`*.functions.ts`) |
| `drizzle/migrations/` | SQL migrations, the source of truth for the schema |
| `supabase/schema.puml` | PlantUML data model, kept in sync with the migrations |

## Usage

1. Sign in, then pick your location from the avatar menu.
2. **Train:** start a new workout or open a planned one, then press *Start workout*. Toggle *Run as circuit* to go lap by lap.
3. **Log:** review completed workouts, press the repeat icon to plan one again, or the trash icon to delete it (with confirmation).
4. **AI:** choose the number of workouts, days, purpose, length, location and start date, then accept the suggestions you want. They appear under Train.
5. **Settings** (admin only, via the avatar): locations, exercises and users.

## Data model

The full PlantUML model lives in [`supabase/schema.puml`](supabase/schema.puml). Below is the same model as a Mermaid diagram, which GitHub renders.

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : has
  USERS ||--o{ ADMIN_USER_VIEWS : "actor / target"
  USERS ||--o{ GYMS : owns
  USERS ||--o{ WORKOUTS : owns
  USERS ||--o{ LOG_ENTRIES : owns
  USERS ||--o{ TRAINING_AI_HISTORY : owns
  USERS ||--o{ TRAINING_GOALS : owns
  USERS ||--o| TRAINING_PROFILES : has
  GYMS ||--o{ GYM_EQUIPMENT : "CASCADE"
  EXERCISE_EQUIPMENT ||--o{ GYM_EQUIPMENT : "RESTRICT"
  EXERCISES ||--o{ LOG_ENTRIES : "RESTRICT"
  EXERCISES ||--o{ WORKOUT_EXERCISES : "RESTRICT"
  WORKOUTS ||--o{ WORKOUT_EXERCISES : "CASCADE"
  EXERCISE_CATEGORIES ||--o{ EXERCISES : "RESTRICT"
  EXERCISE_EQUIPMENT |o--o{ EXERCISES : "RESTRICT"
  USERS ||--o{ EXERCISE_SUGGESTIONS : proposes
  EXERCISE_CATEGORIES |o--o{ EXERCISE_SUGGESTIONS : "RESTRICT"
  EXERCISE_EQUIPMENT |o--o{ EXERCISE_SUGGESTIONS : "RESTRICT"
  EXERCISE_SUGGESTIONS {
    uuid id PK
    uuid user_id
    text name
    uuid category_id FK
    uuid equipment_id FK
    text instructions
    text source_url
    timestamptz created_at
  }
  WORKOUTS |o--o{ LOG_ENTRIES : "SET NULL"
  GYMS |o--o{ LOG_ENTRIES : "performed at"
  GYMS |o--o{ WORKOUTS : "planned at"
  TRAINING_AI_HISTORY |o--o{ WORKOUTS : "accepted from"
  WORKOUTS |o--o{ WORKOUTS : "copied from"

  USER_ROLES {
    uuid id PK
    uuid user_id FK
    app_role role
  }
  ADMIN_USER_VIEWS {
    uuid id PK
    uuid auth_session_id "unique while active"
    uuid actor_id
    uuid target_user_id
    timestamptz started_at
    timestamptz ended_at
  }
  GYMS {
    uuid id PK
    uuid user_id
    text name
    text description
    boolean is_public
    boolean is_default "unique when true"
  }
  EXERCISES {
    uuid id PK
    text code UK
    text name
    uuid category_id FK
    uuid equipment_id FK
    text reps_unit "reps|sec|min"
    text instructions
    jsonb image_urls
    boolean is_active
  }
  EXERCISE_CATEGORIES {
    uuid id PK
    text name UK
    text code_prefix UK
    text color
    int sort_order
  }
  EXERCISE_EQUIPMENT {
    uuid id PK
    text name UK
  }
  GYM_EQUIPMENT {
    uuid gym_id PK, FK
    uuid equipment_id PK, FK
    numeric max_load_kg
  }
  WORKOUTS {
    uuid id PK
    uuid user_id
    text title
    text created_by "user | ai"
    date scheduled_date
    uuid gym_id FK
    boolean is_circuit
    boolean is_spontaneous
    uuid ai_history_id FK
    uuid source_workout_id FK
    timestamptz started_at
    timestamptz completed_at
    timestamptz created_at
  }
  WORKOUT_EXERCISES {
    uuid id PK
    uuid workout_id FK
    uuid exercise_id FK
    text phase "intro | main | outro"
    int sort_order
    int target_sets
    int target_reps
    text target_load
    text note
  }
  LOG_ENTRIES {
    uuid id PK
    uuid user_id
    uuid workout_id FK
    uuid exercise_id FK
    date date
    text status "completed"
    int sets
    int reps
    text load
    text note
    smallint effort "1-5, nullable"
    uuid gym_id FK
    text phase "intro | main | outro"
    smallint lap "actual circuit lap; NULL for legacy"
    smallint set_number "actual set ordinal; NULL for legacy"
  }
  AI_PROVIDERS ||--o{ AI_MODELS : "RESTRICT"
  AI_MODELS ||--o{ AI_ACTIVE_MODELS : "purpose match / RESTRICT"
  AI_MODELS |o--o{ TRAINING_AI_HISTORY : "RESTRICT; legacy NULL"
  AI_PROVIDERS {
    text id PK
    text name
    text kind "lovable_gateway | azure_openai"
    timestamptz created_at
  }
  AI_MODELS {
    uuid id PK "unique(id,purpose)"
    text provider_id FK
    text purpose "text | image"
    text model_name "unique(provider_id,model_name,purpose)"
    text display_name
    numeric input_usd_per_mtoken "text only; >=0"
    numeric output_usd_per_mtoken "text only; >=0"
    numeric image_usd_per_image "image only; >=0"
    boolean is_active
    timestamptz created_at
  }
  AI_ACTIVE_MODELS {
    text purpose PK
    uuid model_id FK "composite(model_id,purpose); active required"
    timestamptz updated_at
    uuid updated_by
  }
  TRAINING_AI_HISTORY {
    uuid id PK
    uuid user_id
    jsonb request
    jsonb insights
    int input_tokens
    int output_tokens
    numeric cost_usd
    text model "recorded name"
    uuid model_id FK "legacy NULL; no backfill"
    timestamptz generated_at
  }
  TRAINING_GOALS {
    uuid id PK
    uuid user_id
    text text
    date target_date
    text status
    timestamptz created_at
  }
  TRAINING_PROFILES {
    uuid user_id PK
    int birth_year
    text pace
    boolean use_for_ai
  }
  AI_TIERS ||--o{ USER_MEMBERSHIPS : "RESTRICT"
  AI_TIERS ||--o{ BILLING_SUBSCRIPTIONS : "RESTRICT"
  BILLING_ACCOUNTS ||--o{ BILLING_SUBSCRIPTIONS : "CASCADE"
  USER_MEMBERSHIPS {
    uuid user_id PK
    text tier_id FK
    date starts_on
    date ends_on "CHECK >= starts_on"
    text stripe_reference UK
    uuid verified_by
    timestamptz verified_at
  }
  BILLING_ACCOUNTS {
    uuid user_id PK
    text stripe_customer_id UK
  }
  BILLING_SUBSCRIPTIONS {
    text stripe_subscription_id PK
    uuid user_id FK
    text tier_id FK
    text stripe_price_id
    text status
    timestamptz period_end
    boolean cancel_at_period_end
    timestamptz updated_at
  }
  AI_TIERS {
    text id PK
    text name
    int monthly_ai_quota
    boolean is_default
  }
  USER_CONSENTS {
    uuid user_id PK
    int terms_version PK
    timestamptz consented_at
  }
  languages ||--o{ exercise_translations : language
  languages ||--o{ category_translations : language
  languages ||--o{ equipment_translations : language
  languages ||--o{ training_ai_history : language
  exercises ||--o{ exercise_translations : CASCADE
  exercise_categories ||--o{ category_translations : CASCADE
  exercise_equipment ||--o{ equipment_translations : CASCADE
```


## Adding a language (i18n)

Add a locale JSON file and a `languages` row; no language-list code changes are needed. See [TRANSLATIONS.md](TRANSLATIONS.md) for the complete process.

## Public pages, memberships and launch

- `/about`, `/features`, `/membership` and `/exercises` are public English pages; `/exercise-bank` retains the signed-in exercise workflow.
- New ordinary users start at Gymmet with all equipment. Active supporters manage private locations in Settings.
- Users can delete their account from the avatar menu; admins can search users and verify manual Stripe payments by account ID and date range.
- Stripe Supporter pricing is live at €4/month or €40/year in EUR. Checkout is enabled when the Stripe key exists unless `RAPPGYM_BILLING_ENABLED="false"`; subscription status syncs from Stripe on read, with an optional signature-verified webhook. VAT/Stripe Tax checks remain owner actions.
- See [LAUNCH.md](LAUNCH.md) for current billing state, LinkedIn copy, legal checks and remaining security/verification work.

## Foundry catalogue example

Secrets `FOUNDRY_ENDPOINT` and `FOUNDRY_API_KEY` are entered through Lovable’s secure form.
Endpoint shape: `https://YOUR-RESOURCE.openai.azure.com/openai/v1` (resource root also accepted); no `api-version`.
Text and image deployments use the same resource and credentials. `model_name` must be the **deployment name**, not the underlying GPT model name.

Example row (not automatically inserted or activated; replace deployment/display name and **illustrative prices** with your own):

```sql
INSERT INTO public.ai_models
  (provider_id, purpose, model_name, display_name, input_usd_per_mtoken, output_usd_per_mtoken)
VALUES
  ('foundry', 'text', 'rappgym-gpt-deployment', 'Foundry GPT', 1.25, 10);
-- For an image row: purpose='image', token prices NULL, image_usd_per_image set.
```

Choose the new model under Settings → AI models, or compare it on one admin AI request.
Retire via `is_active=false`; do not delete. A retired active model fails explicitly until another is selected.
Prices are configured USD estimates; historical `cost_usd` is never recalculated. Lovable seeds preserve the earlier text estimate; the new image seed is 0.15 USD/image, not an invoice.
