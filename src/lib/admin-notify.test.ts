import { describe, expect, it } from "vitest";
import { adminNotificationPayload, adminRecipients } from "./admin-notify";

describe("admin notifications", () => {
  it("always includes gym inbox and dedupes admins case-insensitively", () => {
    expect(adminRecipients(["A@x.se", "a@x.se", "GYM@rappsol.com", null])).toEqual(["gym@rappsol.com", "A@x.se"]);
  });
  it("contains only name, email and detail", () => {
    const p = adminNotificationPayload("ai_quota_exceeded", { name: "Ann\nX", email: "a@x.se" }, "Quota: 30/30", ["gym@rappsol.com"]);
    expect(p.Content.Subject).toBe("[RappGym] AI quota used up: Ann X");
    expect(p.Content.Body[0]!.Content).toBe("AI quota used up\nName: Ann X\nEmail: a@x.se\nQuota: 30/30");
  });
});
