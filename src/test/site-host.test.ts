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

import { marketingRedirectHref } from "@/lib/site-host";
describe("marketingRedirectHref", () => {
  it("redirects production app hosts to rappgym.com, keeping path and query", () => {
    expect(marketingRedirectHref("rappgym.app", "/about?x=1")).toBe("https://rappgym.com/about?x=1");
    expect(marketingRedirectHref("www.rappgym.app", "/privacy")).toBe("https://rappgym.com/privacy");
  });
  it("leaves marketing and preview hosts alone", () => {
    expect(marketingRedirectHref("rappgym.com", "/about")).toBeNull();
    expect(marketingRedirectHref("id-preview--x.lovable.app", "/about")).toBeNull();
  });
});
