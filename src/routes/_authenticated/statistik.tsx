import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/statistik")({
  staticData: { sitemap: false },
  beforeLoad: () => { throw redirect({ to: "/home", replace: true }); },
});
