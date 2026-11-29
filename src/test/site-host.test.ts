import { describe, expect, it } from "vitest";
import { siteKindForHost } from "@/lib/site-host";

describe("siteKindForHost", () => {
  it.each(["rappgym.com", "www.rappgym.com", "RappGym.com:443", "rappgym.com."])("%s is marketing", (h) =>
    expect(siteKindForHost(h)).toBe("marketing"),
  );
  it.each(["rappgym.app", "www.rappgym.app", "gym.rappsol.com", "localhost:8080", "", null])("%s is app", (h) =>
    expect(siteKindForHost(h)).toBe("app"),
  );
});
