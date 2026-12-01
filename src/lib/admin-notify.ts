export type AdminEventType = "new_user" | "first_workout" | "ai_request" | "ai_quota_exceeded";
export const ADMIN_INBOX = "gym@rappsol.com";

const clean = (s: string) => s.replace(/[\r\n\u0000-\u001f]/g, " ").slice(0, 120);

/** Inbox first, then admins, case-insensitively deduplicated. */
export function adminRecipients(adminEmails: readonly (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const e of [ADMIN_INBOX, ...adminEmails]) {
    const v = e?.trim();
    if (!v || seen.has(v.toLowerCase())) continue;
    seen.add(v.toLowerCase());
    out.push(v);
  }
  return out;
}

const TITLES: Record<AdminEventType, string> = {
  new_user: "New user",
  first_workout: "First workout",
  ai_request: "AI request",
  ai_quota_exceeded: "AI quota used up",
};

/** Administrative facts only: never training content, prompts or health data. */
export function adminNotificationPayload(type: AdminEventType, user: { name: string; email: string }, detail: string, recipients: string[]) {
  const who = clean(user.name) || clean(user.email);
  return {
    Recipients: { To: recipients },
    Content: {
      From: `RappGym <${ADMIN_INBOX}>`,
      Subject: `[RappGym] ${TITLES[type]}: ${who}`,
      Body: [{ ContentType: "PlainText", Charset: "utf-8", Content: `${TITLES[type]}\nName: ${clean(user.name)}\nEmail: ${clean(user.email)}${detail ? `\n${clean(detail)}` : ""}` }],
    },
  };
}
