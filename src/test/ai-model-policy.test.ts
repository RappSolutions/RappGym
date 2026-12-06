import { describe, it, expect } from "vitest";
import { foundryBaseUrl, selectAiModel, type AiModel } from "@/lib/ai-model-policy";

const model: AiModel = { id: "a1000000-0000-4000-8000-000000000001", provider_id: "lovable", purpose: "text", model_name: "openai/gpt-6-astra", display_name: "GPT-6 Astra", input_usd_per_mtoken: 1.25, output_usd_per_mtoken: 10, image_usd_per_image: null, is_active: true, created_at: "2026-12-06T00:00:00Z" };
describe("AI catalogue selection", () => {
  it("uses the global active model for an ordinary request", () => {
    expect(selectAiModel([model], "text", model.id, undefined, false).id).toBe(model.id);
  });
  it("rejects non-admin per-request overrides", () => {
    expect(() => selectAiModel([model], "text", model.id, model.id, false)).toThrow("aiModels.adminOnly");
  });
  it("allows an admin override without changing global selection", () => {
    const foundry = { ...model, id: "a1000000-0000-4000-8000-000000000003", provider_id: "foundry", model_name: "my-deployment" };
    expect(selectAiModel([model, foundry], "text", model.id, foundry.id, true).id).toBe(foundry.id);
    expect(selectAiModel([model, foundry], "text", model.id, undefined, false).id).toBe(model.id);
  });
  it("rejects retired models, including a retired global model", () => {
    expect(() => selectAiModel([{ ...model, is_active: false }], "text", model.id, undefined, false)).toThrow("aiModels.unavailable");
  });
  it("enforces purpose", () => {
    expect(() => selectAiModel([model], "image", model.id, undefined, false)).toThrow("aiModels.unavailable");
  });
  it("never falls back when the chosen model is missing", () => {
    expect(() => selectAiModel([model], "text", "missing", undefined, false)).toThrow("aiModels.unavailable");
  });
});
describe("Foundry endpoint", () => {
  it("accepts the agreed v1 endpoint without api-version", () => {
    expect(foundryBaseUrl("https://example.openai.azure.com/openai/v1/")).toBe("https://example.openai.azure.com/openai/v1");
    expect(foundryBaseUrl("https://example.openai.azure.com")).toBe("https://example.openai.azure.com/openai/v1");
  });
  it("rejects insecure, credential-bearing and versioned URLs", () => {
    for (const url of ["http://example.com", "https://user:password@example.com", "https://example.com/openai/v1?api-version=x", "https://example.com/openai/deployments/x"]) expect(() => foundryBaseUrl(url)).toThrow();
  });
});