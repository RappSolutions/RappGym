import { createIsomorphicFn } from "@tanstack/react-start";
import { redirect } from "@tanstack/react-router";
import { getRequestHeader } from "@tanstack/react-start/server";
import { marketingRedirectHref, siteKindForHost, type SiteKind } from "./site-host";

/** Request Host during SSR, window.location in the browser, so both render the same site. */
export const currentSiteKind = createIsomorphicFn()
  .server((): SiteKind => siteKindForHost(getRequestHeader("x-forwarded-host") ?? getRequestHeader("host")))
  .client((): SiteKind => siteKindForHost(window.location.host));

const currentHost = createIsomorphicFn()
  .server(() => getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? null)
  .client(() => window.location.host);

/** beforeLoad guard for public-only routes: rappgym.app/<path> → 301 https://rappgym.com/<path>. */
export function redirectPublicToMarketing({ location }: { location: { href: string } }) {
  const href = marketingRedirectHref(currentHost(), location.href);
  if (href) throw redirect({ href, statusCode: 301 });
}
