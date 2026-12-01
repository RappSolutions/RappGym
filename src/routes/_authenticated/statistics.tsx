import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/statistics")({
  staticData: { sitemap: false },
  beforeLoad: () => { throw redirect({ to: "/home", replace: true }); },
});
