import { Link, useRouteContext } from "@tanstack/react-router";
import { APP_ORIGIN } from "@/lib/site-host";
import type { ReactNode } from "react";
import logo from "@/assets/RappGym_1024.png";
import { Button } from "@/components/ui/button";
/** "/" is the marketing landing on rappgym.com, so app entry links go to the app origin there. */
export function AppEntryLink({ children, className }: { children: ReactNode; className?: string }) {
  const { site } = useRouteContext({ from: "__root__" });
  return site === "marketing" ? (
    <a href={APP_ORIGIN} className={className}>{children}</a>
  ) : (
    <Link to="/" className={className}>{children}</Link>
  );
}

export function PublicFrame({ children, subtitle }: { children: ReactNode; subtitle?: string }) {
  const { site } = useRouteContext({ from: "__root__" });
  return (
    <div lang="en" className="app-sheet mx-auto min-h-screen max-w-4xl">
      <header className="app-masthead flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link
          to={site === "marketing" ? "/" : "/about"}
          className="brand-wordmark flex min-w-0 items-center gap-3 font-display text-2xl font-bold sm:text-3xl"
        >
          <img src={logo} alt="" className="size-12 shrink-0 sm:size-14" />
          <span className="min-w-0">
            <span className="block truncate">{site === "marketing" ? "RappGym" : "RappGym.app"}</span>
            {subtitle && <span className="block truncate text-sm font-normal sm:text-base">{subtitle}</span>}
          </span>
        </Link>
        <Button
          asChild
          size="sm"
          className="shrink-0 border border-primary-foreground/50 bg-brand-royal text-primary-foreground hover:bg-brand-blue hover:text-primary-foreground"
        >
          <AppEntryLink>Open app</AppEntryLink>
        </Button>
      </header>
      <nav
        aria-label="RappGym"
        className="flex flex-wrap gap-x-5 gap-y-2 border-b px-4 py-3 text-sm"
      >
        <Link to={site === "marketing" ? "/" : "/about"}>Home</Link>
        <Link to="/features">Features</Link>
        <Link to="/exercises">Exercises</Link>
        <Link to="/membership">Supporter</Link>
        <Link to="/privacy">Privacy</Link>
      </nav>
      <main className="space-y-8 px-4 py-8 sm:px-8">{children}</main>
      <footer className="flex flex-wrap justify-between gap-3 border-t px-4 py-5 text-xs text-muted-foreground">
        <span>Rapp Solutions AB · Sweden</span>
        <a
          href="https://jonasr.app/me/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Made by Jonas Rapp
        </a>
        <a href="mailto:gym@rappsol.com" className="underline">
          gym@rappsol.com
        </a>
      </footer>
    </div>
  );
}
