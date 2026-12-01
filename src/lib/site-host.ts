/** Hostnames that serve the public marketing site at "/"; every other host serves the app. */
export const APP_ORIGIN = "https://rappgym.app";
export const MARKETING_ORIGIN = "https://rappgym.com";
export const MARKETING_HOSTS: readonly string[] = ["rappgym.com", "www.rappgym.com"];
export type SiteKind = "marketing" | "app";

export function siteKindForHost(host: string | null | undefined): SiteKind {
  const name = (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  return MARKETING_HOSTS.includes(name) ? "marketing" : "app";
}

/** Production app hosts whose public pages permanently redirect to MARKETING_ORIGIN (previews keep serving them). */
export const APP_HOSTS: readonly string[] = ["rappgym.app", "www.rappgym.app"];

export function marketingRedirectHref(host: string | null | undefined, path: string): string | null {
  const name = (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  return APP_HOSTS.includes(name) ? `${MARKETING_ORIGIN}${path}` : null;
}
