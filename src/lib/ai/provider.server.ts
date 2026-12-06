import { createOpenAI } from "@ai-sdk/openai";
import { Output, streamText, zodSchema, type ModelMessage } from "ai";
import { generateImage, streamResponse } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { foundryBaseUrl, selectAiModel, type AiModel, type AiProvider, type AiPurpose } from "@/lib/ai-model-policy";

export type ResolvedAiModel = { model: AiModel; provider: AiProvider };

export async function resolveModel(client: SupabaseClient<Database>, userId: string, purpose: AiPurpose, overrideId?: string): Promise<ResolvedAiModel> {
  let isAdmin = false;
  if (overrideId) {
    const role = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("aiModels.adminOnly");
    isAdmin = true;
  }
  const active = await client.from("ai_active_models").select("model_id").eq("purpose", purpose).maybeSingle();
  if (active.error) throw new Error("aiModels.unavailable");
  const id = overrideId ?? active.data?.model_id;
  if (!id) throw new Error("aiModels.unavailable");
  const result = await client.from("ai_models").select("*").eq("id", id).maybeSingle();
  if (result.error) throw new Error("aiModels.unavailable");
  const model = selectAiModel(result.data ? [result.data] : [], purpose, active.data?.model_id, overrideId, isAdmin);
  const provider = await client.from("ai_providers").select("*").eq("id", model.provider_id).single();
  if (provider.error) throw new Error("aiModels.unavailable");
  return { model, provider: provider.data };
}

function foundryConnection() {
  const endpoint = process.env["FOUNDRY_ENDPOINT"];
  const key = process.env["FOUNDRY_API_KEY"];
  if (!endpoint || !key) throw new Error("aiModels.notConfigured");
  try { return { baseURL: foundryBaseUrl(endpoint), headers: { "api-key": key } }; }
  catch { throw new Error("aiModels.notConfigured"); }
}

// Protocol contracts supported by the generated SDK, not the editable model catalogue.
const responsesContracts = ["openai/chat-latest", "openai/gpt-5", "openai/gpt-5-mini", "openai/gpt-5-nano", "openai/gpt-5.2", "openai/gpt-5.4", "openai/gpt-5.4-mini", "openai/gpt-5.4-nano", "openai/gpt-5.4-pro", "openai/gpt-5.5", "openai/gpt-5.5-pro", "openai/gpt-5.6-luna", "openai/gpt-5.6-sol", "openai/gpt-5.6-terra", "openai/gpt-6-astra"] satisfies ReadonlyArray<Parameters<typeof streamResponse>[0]["model"]>;
function hasResponsesContract(model: string): model is Parameters<typeof streamResponse>[0]["model"] { return responsesContracts.some((m) => m === model); }

const completedResponse = z.object({
  output: z.array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional() })),
  usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }).nullish(),
});

export async function generateStructured<T>(request: Request, resolved: ResolvedAiModel, schema: z.ZodType<T>, messages: ModelMessage[], instructions?: string) {
  const { model, provider } = resolved;
  if (provider.kind === "azure_openai") {
    const connection = foundryConnection();
    const openai = createOpenAI({ ...connection, apiKey: "", fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.delete("Authorization");
      return fetch(input, { ...init, headers });
    } });
    const result = streamText({ model: openai.responses(model.model_name), output: Output.object({ schema }), messages,
      ...(instructions ? { system: instructions } : {}), maxRetries: 0, abortSignal: request.signal,
      providerOptions: { openai: { store: false } },
    });
    const output = await result.output;
    const usage = await result.totalUsage;
    return { output, inputTokens: usage.inputTokens ?? null, outputTokens: usage.outputTokens ?? null };
  }
  if (provider.kind !== "lovable_gateway" || !hasResponsesContract(model.model_name)) throw new Error("aiModels.unsupported");
  const input: NonNullable<Parameters<typeof streamResponse>[0]["input"]> = messages.map((message) => {
    if (message.role !== "user") throw new Error("aiModels.unsupported");
    if (typeof message.content === "string") return { role: "user", content: message.content };
    return { role: "user", content: message.content.map((part) => {
      if (part.type === "text") return { type: "input_text", text: part.text };
      if (part.type === "image" && part.image instanceof URL) return { type: "input_image", image_url: part.image.href, detail: "auto" };
      throw new Error("aiModels.unsupported");
    }) };
  });
  const common = { input,
    ...(instructions ? { instructions } : {}),
    text: { format: { type: "json_schema" as const, name: "rappgym_result", strict: true, schema: { ...await zodSchema(schema).jsonSchema } } },
  };
  // Literal discriminants are required by the SDK's model-specific payload union.
  // This dispatch validates protocol contracts; the DB still chooses the model.
  const reasoning = { reasoning: { effort: "low" as const, summary: "auto" as const }, include: ["reasoning.encrypted_content" as const] };
  const payload = ((): Parameters<typeof streamResponse>[0] => {
    switch (model.model_name) {
      case "openai/chat-latest": return { ...common, model: model.model_name };
      case "openai/gpt-5": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5-mini": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5-nano": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.2": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.4": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.4-mini": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.4-nano": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.4-pro": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.5": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.5-pro": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.6-luna": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.6-sol": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-5.6-terra": return { ...common, ...reasoning, model: model.model_name };
      case "openai/gpt-6-astra": return { ...common, ...reasoning, model: model.model_name };
      default: throw new Error("aiModels.unsupported");
    }
  })();
  const stream = await streamResponse(payload, { signal: request.signal, maxRetries: 0 });
  let response: z.infer<typeof completedResponse> | undefined;
  for await (const event of stream) {
    if (event.type === "response.completed") response = completedResponse.parse(event.response);
    // The SDK throws GatewayError for failed/error frames; incomplete remains a native event.
    if (event.type === "response.incomplete") throw new Error("aiModels.requestFailed");
  }
  if (!response) throw new Error("aiModels.requestFailed");
  const text = response.output.flatMap((item) => item.content ?? []).filter((part) => part.type === "output_text").map((part) => part.text ?? "").join("");
  return { output: schema.parse(JSON.parse(text)), inputTokens: response.usage?.input_tokens ?? null, outputTokens: response.usage?.output_tokens ?? null };
}

const imageResponse = z.object({ data: z.array(z.object({ b64_json: z.string().optional() })).optional() });
export async function generateProviderImage(resolved: ResolvedAiModel, prompt: string): Promise<Uint8Array> {
  let body: unknown;
  if (resolved.provider.kind === "lovable_gateway") {
    // The existing OpenAI image contract is shared by these generated model IDs.
    const model = resolved.model.model_name;
    if (model !== "openai/gpt-image-2.5-sunburst" && model !== "openai/gpt-image-2") throw new Error("aiModels.unsupported");
    body = await generateImage({ model, prompt, size: "1536x1024" }, { maxRetries: 0 });
  } else if (resolved.provider.kind === "azure_openai") {
    const connection = foundryConnection();
    const response = await fetch(`${connection.baseURL}/images/generations`, { method: "POST", headers: { ...connection.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ model: resolved.model.model_name, prompt, size: "1536x1024" }),
    });
    if (!response.ok) throw new Error("aiModels.requestFailed");
    body = await response.json();
  } else throw new Error("aiModels.unsupported");
  const b64 = imageResponse.parse(body).data?.[0]?.b64_json;
  if (!b64) throw new Error("aiModels.noImage");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}