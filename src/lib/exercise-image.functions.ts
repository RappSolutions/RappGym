import { createServerFn } from "@tanstack/react-start";
import { assertUserViewWritable } from "@/lib/user-view-guard";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { i18n, defaultLanguage, languageCodeSchema } from "@/lib/i18n-core";

/** Generates one exercise illustration on explicit request and stores it in the caller's private folder. */
export const generateExerciseImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ exerciseId: z.string().uuid(), wishes: z.string().max(1000).default(""), modelId: z.string().uuid().optional(), language: languageCodeSchema.default(defaultLanguage) }))
  .handler(async ({ data, context }): Promise<{ path: string | null; error: string | null; costUsd?: number }> => {
    const { supabase, userId } = context;
    await assertUserViewWritable(supabase);
    const { data: ex } = await supabase.from("exercises").select("id,code,name,instructions,eq:exercise_equipment(name)").eq("id", data.exerciseId).maybeSingle();
    if (!ex) return { path: null, error: "Exercise not found." };
    const prompt = [
      "Clean instructional fitness illustration on a plain white background, two panels side by side showing the start position and the end position of the exercise.",
      "Simple flat vector style, one neutral athletic figure, clear body posture, subtle arrows showing the movement, no text, no logos.",
      `Exercise: ${ex.name}. Equipment: ${(ex.eq as { name: string } | null)?.name || "none"}.`,
      ex.instructions ? `How it is performed: ${ex.instructions}` : "",
      data.wishes.trim() ? `User wishes (follow if reasonable): ${data.wishes.trim()}` : "",
    ].filter(Boolean).join("\n");
    try {
    const { resolveModel, generateProviderImage } = await import("@/lib/ai/provider.server");
    const { imageCostUsd } = await import("@/lib/ai-cost");
    const model = await resolveModel(supabase, userId, "image", data.modelId);
    const bytes = await generateProviderImage(model, prompt);
    const path = `${userId}/${ex.id}-${Date.now()}.png`;
    const { error } = await supabase.storage.from("exercise-images").upload(path, bytes, { contentType: "image/png" });
    if (error) return { path: null, error: error.message };
    return { path: `storage:${path}`, error: null, costUsd: imageCostUsd(model.model) };
    } catch (error) {
      const key = error instanceof Error && error.message.startsWith("aiModels.") ? error.message as "aiModels.requestFailed" : "aiModels.requestFailed";
      return { path: null, error: i18n.getFixedT(data.language)(key) };
    }
  });
