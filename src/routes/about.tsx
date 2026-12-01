import { createFileRoute } from "@tanstack/react-router";
import { redirectPublicToMarketing } from "@/lib/site-kind";
import { AboutPage } from "@/components/dotcom/AboutPage";
import { publicHead } from "@/lib/public-head";

export const Route = createFileRoute("/about")({
  beforeLoad: redirectPublicToMarketing,
  staticData: { sitemap: true },
  head: () => publicHead(
    "About Jonas and the app",
    "Why Jonas Rapp built RappGym: moving, making useful tools, learning, and sharing more enjoyable, varied workouts.",
  ),
  component: AboutPage,
});