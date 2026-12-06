import { i18n, languageCodeSchema } from "@/lib/i18n-core";
import { assertUserViewWritable } from "@/lib/user-view-guard";
import { EXERCISE_SELECT, normalizeExercise } from "@/lib/exercise-refs";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const imageSchema = z.string().max(4_000_000).refine((s) => /^https?:\/\//i.test(s) || /^data:image\/(jpeg|png|webp|gif);base64,/.test(s), "Invalid image");

export const scanLocationPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ gymId: z.string().uuid(), image: imageSchema, language: languageCodeSchema, modelId: z.string().uuid().optional() }))
  .handler(async ({ data, context }): Promise<{ equipmentIds: string[]; equipment: string; error: string | null; costUsd?: number | null }> => {
    const { supabase, userId } = context;
    await assertUserViewWritable(supabase, data.language);
    const fail = (error: string) => ({ equipmentIds: [], equipment: "", error });
    const { data: gym } = await supabase.from("gyms").select("id").eq("id", data.gymId).maybeSingle();
    if (!gym) return fail(i18n.getFixedT(data.language)("server.locationNotFound"));
    const { data: exerciseRows, error } = await supabase.from("exercises").select(EXERCISE_SELECT).eq("is_active", true);
    if (error) throw new Error(error.message);
    const exercises = (exerciseRows as unknown as Parameters<typeof normalizeExercise>[0][]).map(normalizeExercise);
    try {
      const { resolveModel } = await import("@/lib/ai/provider.server");
      const model = await resolveModel(supabase, userId, "text", data.modelId);
      const { scanLocationImage } = await import("@/lib/ai/location-scan.server");
      const { output, inputTokens, outputTokens } = await scanLocationImage(getRequest(), model, data.image, exercises.map(({ code, name, equipment, category }) => ({ code, name, equipment, category })), data.language);
      const { aiCostUsd } = await import("@/lib/ai-cost");
      const costUsd = inputTokens != null && outputTokens != null ? aiCostUsd(model.model, inputTokens, outputTokens) : null;
      const wanted = new Set(output.codes.map((c) => c.toUpperCase()));
      // Matched exercises only reveal which stations exist; the location stores equipment, never exercise links.
      const equipmentIds = [...new Set(exercises.filter((e) => wanted.has(e.code.toUpperCase()) && e.equipment_id).map((e) => e.equipment_id as string))];
      return { equipmentIds, equipment: output.equipment.slice(0, 300), error: null, costUsd };
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("aiModels.")) return fail(i18n.getFixedT(data.language)(err.message as "aiModels.unavailable"));
      const { APICallError } = await import("ai");
      if (APICallError.isInstance(err)) {
        let message = err.message;
        try { const body = JSON.parse(err.responseBody ?? "{}"); message = body.message ?? body.error?.message ?? message; } catch { /* keep */ }
        return fail(message);
      }
      return fail(i18n.getFixedT(data.language)("server.thePhotoCouldNotBe"));
    }
  });
