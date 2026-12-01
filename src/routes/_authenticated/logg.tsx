import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/logg")({
  staticData: { sitemap: false },
  beforeLoad: () => { throw redirect({ to: "/log", replace: true }); },
});
