import { i18n, supportedLanguages } from "@/lib/i18n-core";
import { assertUserViewWritable } from "@/lib/user-view-guard";
import { EXERCISE_SELECT, normalizeExercise } from "@/lib/exercise-refs";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const imageSchema = z.string().max(4_000_000).refine((s) => /^https?:\/\//i.test(s) || /^data:image\/(jpeg|png|webp|gif);base64,/.test(s), "Invalid image");

export const scanLocationPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ gymId: z.string().uuid(), image: imageSchema, language: z.enum(supportedLanguages) }))
  .handler(async ({ data, context }): Promise<{ equipmentIds: string[]; equipment: string; error: string | null }> => {
    const { supabase, userId } = context;
    await assertUserViewWritable(supabase, data.language);
    const fail = (error: string) => ({ equipmentIds: [], equipment: "", error });
    const { data: gym } = await supabase.from("gyms").select("id").eq("id", data.gymId).maybeSingle();
    if (!gym) return fail(i18n.getFixedT(data.language)("server.locationNotFound"));
    const { data: exerciseRows, error } = await supabase.from("exercises").select(EXERCISE_SELECT).eq("is_active", true);
    if (error) throw new Error(error.message);
    const exercises = (exerciseRows as unknown as Parameters<typeof normalizeExercise>[0][]).map(normalizeExercise);
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return fail(i18n.getFixedT(data.language)("server.aiIsNotConfiguredYet"));
    try {
      const { scanLocationImage } = await import("@/lib/ai/location-scan.server");
      const result = scanLocationImage(getRequest(), key, data.image, exercises.map(({ code, name, equipment, category }) => ({ code, name, equipment, category })), data.language);
      const output = await result.output;
      const wanted = new Set(output.codes.map((c) => c.toUpperCase()));
      // Matched exercises only reveal which stations exist; the location stores equipment, never exercise links.
      const equipmentIds = [...new Set(exercises.filter((e) => wanted.has(e.code.toUpperCase()) && e.equipment_id).map((e) => e.equipment_id as string))];
      return { equipmentIds, equipment: output.equipment.slice(0, 300), error: null };
    } catch (err) {
      const { APICallError } = await import("ai");
      if (APICallError.isInstance(err)) {
        let message = err.message;
        try { const body = JSON.parse(err.responseBody ?? "{}"); message = body.message ?? body.error?.message ?? message; } catch { /* keep */ }
        return fail(message);
      }
      return fail(i18n.getFixedT(data.language)("server.thePhotoCouldNotBe"));
    }
  });
