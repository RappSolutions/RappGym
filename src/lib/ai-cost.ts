import { intlLocale, type Language } from "./i18n-core";
import { appConfig } from "@/config";
import type { AiModel } from "@/lib/ai-model-policy";
export const SEK_PER_USD = appConfig.ai.sekPerUsd;

export function aiCostUsd(model: Pick<AiModel, "input_usd_per_mtoken" | "output_usd_per_mtoken">, inputTokens: number, outputTokens: number): number {
  if (model.input_usd_per_mtoken == null || model.output_usd_per_mtoken == null) throw new Error("Missing token prices");
  return (inputTokens * model.input_usd_per_mtoken + outputTokens * model.output_usd_per_mtoken) / 1_000_000;
}

export function imageCostUsd(model: Pick<AiModel, "image_usd_per_image">): number {
  if (model.image_usd_per_image == null) throw new Error("Missing image price");
  return model.image_usd_per_image;
}

export const DEFAULT_USAGE = appConfig.ai.defaultUsage;

/** Estimate from earlier runs of the same mode (average), falling back to defaults when there is no history. */
export function estimateUsage(mode: "summary" | "plan", past: readonly { mode: string; inputTokens: number | null; outputTokens: number | null }[]) {
  const runs = past.filter((p) => p.mode === mode && p.inputTokens != null && p.outputTokens != null);
  if (!runs.length) return { ...DEFAULT_USAGE[mode] };
  const avg = (f: (p: (typeof runs)[number]) => number) => Math.round(runs.reduce((n, p) => n + f(p), 0) / runs.length);
  return { input: avg((p) => p.inputTokens ?? 0), output: avg((p) => p.outputTokens ?? 0) };
}

/** "0,09 kr · 2 640 tokens" style text, Swedish or English number formatting. */
export function formatAiCost(model: Pick<AiModel, "input_usd_per_mtoken" | "output_usd_per_mtoken">, inputTokens: number, outputTokens: number, language: Language, approx = false) {
  const locale = intlLocale(language);
  const sek = aiCostUsd(model, inputTokens, outputTokens) * SEK_PER_USD;
  const kr = sek.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tokens = (inputTokens + outputTokens).toLocaleString(locale);
  return `${approx ? "~" : ""}${kr} kr · ${approx ? "~" : ""}${tokens} tokens`;
}
