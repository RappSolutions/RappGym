import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { siteKindForHost, type SiteKind } from "./site-host";

/** Request Host during SSR, window.location in the browser, so both render the same site. */
export const currentSiteKind = createIsomorphicFn()
  .server((): SiteKind => siteKindForHost(getRequestHeader("x-forwarded-host") ?? getRequestHeader("host")))
  .client((): SiteKind => siteKindForHost(window.location.host));
