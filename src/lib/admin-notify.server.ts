import { adminNotificationPayload, adminRecipients, type AdminEventType } from "./admin-notify";

/** Claims (user, type, key) once; only the claiming call mails. Never throws. */
export async function notifyAdmins(userId: string, type: AdminEventType, key: string, detail = ""): Promise<void> {
  try {
    const apiKey = process.env["ELASTIC_EMAIL_API_KEY"];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: claimed, error } = await supabaseAdmin.from("admin_notification_events")
      .upsert({ user_id: userId, event_type: type, event_key: key }, { onConflict: "user_id,event_type,event_key", ignoreDuplicates: true })
      .select("id");
    if (error || !claimed?.length || !apiKey) return;
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(userId);
    const meta = u.user?.user_metadata ?? {};
    const user = { name: String(meta["full_name"] ?? meta["name"] ?? ""), email: u.user?.email ?? "" };
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
    const emails = await Promise.all((roles ?? []).map(async (r) => (await supabaseAdmin.auth.admin.getUserById(r.user_id)).data.user?.email));
    const res = await fetch("https://api.elasticemail.com/v4/emails/transactional", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ElasticEmail-ApiKey": apiKey },
      body: JSON.stringify(adminNotificationPayload(type, user, detail, adminRecipients(emails))),
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) await supabaseAdmin.from("admin_notification_events").update({ sent_at: new Date().toISOString() }).eq("id", claimed[0]!.id);
  } catch {
    /* notifications must never break the user's action */
  }
}
