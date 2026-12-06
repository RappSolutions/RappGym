import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { generateProviderImage, generateStructured, type ResolvedAiModel } from "@/lib/ai/provider.server";

const { gatewayImage, gatewayText, openai, stream } = vi.hoisted(() => ({ gatewayImage: vi.fn(), gatewayText: vi.fn(), openai: vi.fn(), stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ generateImage: gatewayImage, streamResponse: gatewayText }));
vi.mock("@ai-sdk/openai", () => ({ createOpenAI: openai }));
vi.mock("ai", async (original) => ({ ...await original<typeof import("ai")>(), streamText: stream }));
const model: ResolvedAiModel = {
  model: { id: "a1000000-0000-4000-8000-000000000001", provider_id: "foundry", purpose: "text", model_name: "my-deployment", display_name: "Foundry GPT", input_usd_per_mtoken: 2, output_usd_per_mtoken: 8, image_usd_per_image: null, is_active: true, created_at: "2026-12-06T00:00:00Z" },
  provider: { id: "foundry", name: "Microsoft Foundry", kind: "azure_openai", created_at: "2026-12-06T00:00:00Z" },
};
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
describe("AI provider isolation", () => {
  it("uses the Foundry deployment and returns its token usage", async () => {
    vi.stubEnv("FOUNDRY_ENDPOINT", "https://example.openai.azure.com/openai/v1");
    vi.stubEnv("FOUNDRY_API_KEY", "test-key-not-a-credential");
    openai.mockReturnValue({ responses: (name: string) => name });
    stream.mockReturnValue({ output: Promise.resolve({ answer: "ok" }), totalUsage: Promise.resolve({ inputTokens: 12, outputTokens: 7 }) });
    const result = await generateStructured(new Request("https://example.com"), model, z.object({ answer: z.string() }).strict(), [{ role: "user", content: "test" }]);
    expect(result).toEqual({ output: { answer: "ok" }, inputTokens: 12, outputTokens: 7 });
    expect(stream.mock.calls[0]?.[0].model).toBe("my-deployment");
    expect(openai.mock.calls[0]?.[0].baseURL).toBe("https://example.openai.azure.com/openai/v1");
    expect(Object.keys(openai.mock.calls[0]?.[0].headers ?? {})).toEqual(["api-key"]);
    expect(gatewayText).not.toHaveBeenCalled();
  });
  it("never calls Lovable when Foundry secrets are missing", async () => {
    vi.stubEnv("FOUNDRY_ENDPOINT", ""); vi.stubEnv("FOUNDRY_API_KEY", "");
    await expect(generateProviderImage(model, "test")).rejects.toThrow("aiModels.notConfigured");
    expect(gatewayImage).not.toHaveBeenCalled();
  });
  it("uses the same Foundry endpoint/key for image generation and never falls back on failure", async () => {
    vi.stubEnv("FOUNDRY_ENDPOINT", "https://example.openai.azure.com/openai/v1"); vi.stubEnv("FOUNDRY_API_KEY", "test-key-not-a-credential");
    const fetcher = vi.fn().mockResolvedValue(new Response("{}", { status: 503 })); vi.stubGlobal("fetch", fetcher);
    await expect(generateProviderImage({ ...model, model: { ...model.model, purpose: "image", model_name: "image-deployment" } }, "test")).rejects.toThrow("aiModels.requestFailed");
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://example.openai.azure.com/openai/v1/images/generations");
    expect(JSON.parse(fetcher.mock.calls[0]?.[1].body ?? "{}").model).toBe("image-deployment");
    expect(Object.keys(fetcher.mock.calls[0]?.[1].headers ?? {}).sort()).toEqual(["Content-Type", "api-key"]);
    expect(gatewayImage).not.toHaveBeenCalled();
  });
  it("routes Lovable images through its SDK without passing credentials", async () => {
    gatewayImage.mockResolvedValue({ data: [{ b64_json: btoa("image") }] });
    const bytes = await generateProviderImage({ ...model, provider: { ...model.provider, kind: "lovable_gateway" }, model: { ...model.model, model_name: "openai/gpt-image-2.5-sunburst" } }, "test");
    expect(new TextDecoder().decode(bytes)).toBe("image");
    expect(gatewayImage).toHaveBeenCalledWith({ model: "openai/gpt-image-2.5-sunburst", prompt: "test", size: "1536x1024" }, { maxRetries: 0 });
  });
  it("consumes the Lovable stream to completion and validates structured output", async () => {
    gatewayText.mockResolvedValue((async function* () {
      yield { type: "response.completed", response: { output: [{ type: "message", content: [{ type: "output_text", text: '{"answer":"ok"}' }] }], usage: { input_tokens: 4, output_tokens: 3 } } };
    })());
    const result = await generateStructured(new Request("https://example.com"), { ...model, provider: { ...model.provider, kind: "lovable_gateway" }, model: { ...model.model, model_name: "openai/gpt-6-astra" } }, z.object({ answer: z.string() }).strict(), [{ role: "user", content: "test" }]);
    expect(result).toEqual({ output: { answer: "ok" }, inputTokens: 4, outputTokens: 3 });
    expect(gatewayText.mock.calls[0]?.[0].text.format.strict).toBe(true);
    expect(openai).not.toHaveBeenCalled();
  });
});