import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmHost } from "@/components/shared/ConfirmHost";
import { supabase } from "@/integrations/supabase/client";
import { LanguageProvider } from "@/lib/i18n";
import { StartupOverlay } from "@/components/shared/StartupSplash";
import { useSplashHold } from "@/lib/startup-splash";
import { currentSiteKind } from "@/lib/site-kind";
import { appConfig } from "@/config";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  beforeLoad: () => ({ site: currentSiteKind() }),
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: appConfig.brand.colors.background },
      { title: "RappGym" },
      { name: "description", content: "Logga dina gympass och bläddra i din övningsbank." },
      { property: "og:title", content: "RappGym" },
      { property: "og:description", content: "Logga dina gympass och bläddra i din övningsbank." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico?v=rappgym", type: "image/x-icon" },
      { rel: "icon", href: "/favicon.png?v=rappgym", type: "image/png", sizes: "64x64" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;500;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  // Hydration is a hold too: its release grace bridges to the first route's own hold.
  useSplashHold(!hydrated);
  return (
    <html lang={appConfig.language.default}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <StartupOverlay hydrated={hydrated} />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const [identityVersion, setIdentityVersion] = useState(0);
  // Until the first app page past sign-in has loaded, router transitions keep the shared splash up,
  // so session check -> auth guard -> page load reads as one continuous startup.
  const bootLoading = useRouterState({ select: (s) => s.isLoading || s.status === "pending" });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [booted, setBooted] = useState(false);
  useEffect(() => { if (!bootLoading && pathname !== "/") setBooted(true); }, [bootLoading, pathname]);
  useSplashHold(!booted && bootLoading);
  useEffect(() => {
    let uid: string | null | undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const next = session?.user.id ?? null;
      const prev = uid;
      uid = next;
      if (event === "INITIAL_SESSION") return;
      // Same identity (metadata update, token re-issue): refresh route context without remounting open dialogs.
      if (event === "USER_UPDATED" || (event === "SIGNED_IN" && prev === next)) {
        router.invalidate();
        return;
      }
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      queryClient.clear();
      setIdentityVersion((v) => v + 1);
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet key={identityVersion} />
      <Toaster position="top-center" />
      <ConfirmHost />
      </LanguageProvider>
    </QueryClientProvider>
  );
}
