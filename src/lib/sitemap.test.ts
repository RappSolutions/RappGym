import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { isSitemapRouteIncluded, sitemapStaticPaths, sitemapXML } from "./sitemap";

function inventory() {
  const root = createRootRoute({ staticData: { sitemap: false } });
  const home = createRoute({ getParentRoute: () => root, path: "/", staticData: { sitemap: true } });
  const features = createRoute({ getParentRoute: () => root, path: "features", staticData: { sitemap: true } });
  const privateLayout = createRoute({ getParentRoute: () => root, id: "private", staticData: { sitemap: "exclude-subtree" } });
  const privateChild = createRoute({ getParentRoute: () => privateLayout, path: "log", staticData: { sitemap: true } });
  const redirect = createRoute({ getParentRoute: () => root, path: "auth", staticData: { sitemap: false } });
  const dynamic = createRoute({ getParentRoute: () => root, path: "exercises/$code", staticData: { sitemap: true } });
  const router = createRouter({ routeTree: root.addChildren([home, features, redirect, dynamic, privateLayout.addChildren([privateChild])]) });
  return { router, privateChild };
}

describe("public sitemap", () => {
  it("includes public static paths and excludes private, redirect and unexpanded dynamic paths", () => {
    expect(sitemapStaticPaths(inventory().router)).toEqual(["/", "/features"]);
  });
  it("cannot override a private subtree exclusion", () => {
    expect(isSitemapRouteIncluded(inventory().privateChild)).toBe(false);
  });
  it("uses the marketing origin without fabricated lastmod timestamps", () => {
    const xml = sitemapXML("https://rappgym.com", [{ path: "/" }, { path: "/features" }]);
    expect(xml).toContain("<loc>https://rappgym.com/</loc>");
    expect(xml).toContain("<loc>https://rappgym.com/features</loc>");
    expect(xml).not.toContain("<lastmod>");
  });
  it("preserves authoritative lastmod and deduplicates URLs", () => {
    const xml = sitemapXML("https://rappgym.com", [{ path: "/privacy", lastmod: "2026-11-27" }, { path: "/privacy" }]);
    expect(xml.match(/<url>/g)).toHaveLength(1);
    expect(xml).toContain("<lastmod>2026-11-27</lastmod>");
  });
  it("rejects external or malformed paths", () => {
    for (const path of ["//other.example/", "/../log", "/features?x=1", "/%", "/features#x"]) {
      expect(() => sitemapXML("https://rappgym.com", [{ path }])).toThrow("Invalid sitemap path");
    }
  });
});
