import type { Database } from "@/integrations/supabase/types";

export type AiPurpose = "text" | "image";
export type AiModel = Database["public"]["Tables"]["ai_models"]["Row"];
export type AiProvider = Database["public"]["Tables"]["ai_providers"]["Row"];

/** Selection is validated independently of the UI and never falls back. */
export function selectAiModel(models: readonly AiModel[], purpose: AiPurpose, activeId: string | undefined, overrideId: string | undefined, isAdmin: boolean): AiModel {
  if (overrideId && !isAdmin) throw new Error("aiModels.adminOnly");
  const model = models.find((m) => m.id === (overrideId ?? activeId));
  if (!model || model.purpose !== purpose || !model.is_active) throw new Error("aiModels.unavailable");
  return model;
}

/** HTTPS resource root or /openai/v1; never deployment-specific URLs or api-version. */
export function foundryBaseUrl(endpoint: string): string {
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) throw new Error("aiModels.notConfigured");
  const path = url.pathname.replace(/\/+$/, "");
  if (path && path !== "/openai/v1") throw new Error("aiModels.notConfigured");
  return `${url.origin}/openai/v1`;
}