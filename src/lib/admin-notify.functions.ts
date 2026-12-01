import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Called after finishing a workout; the server verifies a completed workout exists. */
export const notifyWorkoutCompleted = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: own } = await context.supabase.rpc("effective_user_id");
    if (own !== context.userId) return { ok: true };
    const { data } = await context.supabase.from("workouts").select("id").eq("user_id", context.userId).not("completed_at", "is", null).limit(1);
    if (data?.length) {
      const { notifyAdmins } = await import("./admin-notify.server");
      await notifyAdmins(context.userId, "first_workout", "1");
    }
    return { ok: true };
  });
