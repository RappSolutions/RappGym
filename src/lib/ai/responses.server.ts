import type { ModelMessage } from "ai";
import { trainingInsightsSchema } from "@/lib/training-insights-schema";
import { generateStructured, type ResolvedAiModel } from "./provider.server";

export function createResponsesCall(request: Request, model: ResolvedAiModel, messages: ModelMessage[], instructions?: string) {
  return generateStructured(request, model, trainingInsightsSchema, messages, instructions);
}
