# AI providers: Microsoft Foundry + Lovable AI, normalized model catalogue

## Current state (verified)
- Insights/plans: `src/lib/training-insights.functions.ts` → `responses.server.ts` (Responses API, structured output, streaming) against the Lovable gateway with `appConfig.ai.model`.
- Location scan: `src/lib/ai/location-scan.server.ts`, same gateway and model.
- Exercise images: `src/lib/exercise-image.functions.ts`, hard-coded `IMAGE_MODEL`, `/v1/images/generations`.
- Pricing: one global constant `AI_PRICE_USD_PER_MTOKEN` in `src/lib/ai-cost.ts`; `training_ai_history` stores `model` (text) and `cost_usd`.

## Schema (one migration)
```text
ai_providers (id text PK: 'lovable' | 'foundry', name, kind text CHECK in ('lovable_gateway','azure_openai'), created_at)
ai_models    (id uuid PK, provider_id FK→ai_providers, purpose text CHECK in ('text','image'),
              model_name text  -- gateway model id or Foundry deployment name
              display_name, input_usd_per_mtoken numeric, output_usd_per_mtoken numeric,
              image_usd_per_image numeric, is_active bool default true, created_at,
              UNIQUE(provider_id, model_name, purpose),
              CHECK text→token prices NOT NULL, image→image price NOT NULL)
ai_active_models (purpose text PK CHECK in ('text','image'), model_id FK→ai_models,
                  updated_at, updated_by uuid)  -- trigger: model.purpose = row.purpose AND model.is_active
training_ai_history.model_id uuid NULL FK→ai_models (new rows only; old rows untouched, text column kept)
```
- Composite FK `(model_id, purpose)` → `ai_models(id, purpose)` enforces purpose match without a trigger; active-check via trigger.
- RLS: authenticated SELECT on all three; no INSERT/UPDATE/DELETE policies. Admin switching of the active model goes through a security-definer RPC `set_active_ai_model(_purpose, _model_id)` gated by `has_role(auth.uid(),'admin')`. Models are added by you manually; retired with `is_active=false`, FK from history prevents deletion.
- Seed: provider `lovable` + current models (`openai/gpt-6-astra` text, `openai/gpt-image-2.5-sunburst` image) set active; provider `foundry` with no models (you add deployments). Seed values taken from `app-config.ts`, which keeps them as defaults.

## Server
- New `src/lib/ai/provider.server.ts`: `resolveModel(supabase, purpose, overrideModelId?)` → `{ model, provider, baseURL, apiKey, headers }`.
  - lovable: gateway URL, `LOVABLE_API_KEY` (read only, never modified), Lovable headers/run-id.
  - foundry: `FOUNDRY_ENDPOINT` + `FOUNDRY_API_KEY`, `api-key` header, OpenAI-compatible `/openai/v1` (Responses + images), deployment name as model.
  - Override accepted only when caller is admin (server-checked); otherwise ignored → error.
  - Missing secret or inactive model → explicit error. No fallback.
- `responses.server.ts`, `location-scan.server.ts`, `exercise-image.functions.ts` take the resolved config instead of hard-coded URL/model. Lovable-only headers applied only for lovable.
- `ai-cost.ts`: `aiCostUsd(model, input, output)` and `imageCostUsd(model)` from catalogue prices; history insert writes `model_id`, `model` text, `cost_usd`.
- Client estimate (`formatAiCost`) gets prices of the active text model via a small read.

## UI (admin only)
- Settings → existing admin area: section "AI-modeller" with one dropdown per purpose (active models of that purpose, label "provider · display_name · price"), calls the RPC.
- AI dialog (TrainingInsights): admin-only compact model select defaulting to active model, sent as `modelId` per request. Non-admins see nothing.
- i18n keys in all six languages.

## Secrets
- Request `FOUNDRY_ENDPOINT` and `FOUNDRY_API_KEY` with the secure form in build mode, after the code exists.

## Docs/tests
- DECISIONS.md (provider abstraction, no fallback, catalogue as data), schema.puml + README Mermaid, ARCHITECTURE.md (AI provider module).
- Tests: cost per model (text and image), override ignored/rejected for non-admin, purpose/inactive resolution errors.

## Open questions for you
1. Foundry image deployment: gpt-image-1 via same Foundry resource? (Assumed yes, same endpoint/key.)
2. Is the Foundry endpoint the new `/openai/v1` style (no api-version)? Assumed yes; otherwise one `FOUNDRY_API_VERSION` tunable in app-config.

## Estimate
- Lean (typecheck + affected tests, no browser): 10–14 credits.
- With Playwright verification of admin views: 15–20 credits.
Build starts only after you approve an estimate in chat.
