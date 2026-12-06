import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { House, Dumbbell, CalendarDays, ClipboardCheck, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { CategoryStyles } from "@/components/exercises/CategoryStyles";
import { ProfileMenu } from "@/components/shared/ProfileMenu";
import { cn } from "@/lib/utils";
import { ActiveWorkout } from "@/components/workout/ActiveWorkout";
import { UserViewProvider } from "@/lib/user-view";
import { ConsentGate } from "@/components/shared/ConsentGate";
import logo from "@/assets/RappGym_1024.png";

export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { run?: string | undefined } => ({ run: typeof search['run'] === "string" && /^[0-9a-f-]{36}$/i.test(search['run']) ? search['run'] : undefined }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/" });
    return { user: data.user };
  },
  component: AppLayout,
});

type NavLabelKey = `nav.tabs.${"home" | "ai" | "exercises" | "workout" | "log" | "settings"}`;

const tabs = [
  { to: "/home", label: "nav.tabs.home" as NavLabelKey, icon: House },
  { to: "/ai", label: "nav.tabs.ai" as NavLabelKey, icon: Sparkles },
  { to: "/exercise-bank", label: "nav.tabs.exercises" as NavLabelKey, icon: Dumbbell },
  { to: "/workout", label: "nav.tabs.workout" as NavLabelKey, icon: CalendarDays },
  { to: "/log", label: "nav.tabs.log" as NavLabelKey, icon: ClipboardCheck },
] as const;

// Active-tab marker style for the bottom navigation: "chip" (default) or "block".
const NAV_STYLE: "chip" | "block" =
  typeof window !== "undefined" && window.localStorage.getItem("navStyle") === "block" ? "block" : "chip";

const pageLabels: [RegExp, NavLabelKey][] = [
  [/^\/home/, "nav.tabs.home"],
  [/^\/workout/, "nav.tabs.workout"],
  [/^\/(exercise-bank|exercises)(\/|$)/, "nav.tabs.exercises"],
  [/^\/log/, "nav.tabs.log"],
  [/^\/ai/, "nav.tabs.ai"],
  [/^\/settings/, "nav.tabs.settings"],
];

function AppLayout() { return <UserViewProvider><AppFrame /></UserViewProvider>; }

function AppFrame() {
  const { user } = Route.useRouteContext();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const match = pageLabels.find(([re]) => re.test(pathname));
  const page = match ? t(match[1]) : "";
  async function signOut() {
    // The root auth listener clears personal data on SIGNED_OUT.
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }
  return (
    <div className="app-sheet mx-auto min-h-screen max-w-2xl pb-24 md:max-w-4xl phone-landscape:max-w-none">
      <header className="app-masthead mb-6 flex items-center justify-between gap-3 py-1.5 pl-1.5 pr-4 sm:pr-6">
        <Link
          to="/home"
          aria-label={t("nav.goToHome")}
          className="brand-wordmark flex min-w-0 items-center gap-3 font-display font-bold no-underline hover:opacity-90"
        >
          <img src={logo} alt="" className="size-[72px] shrink-0 sm:size-[80px]" />
          <span className="min-w-0">
            <span className="block truncate text-2xl sm:text-3xl">RappGym.app</span>
            {page && <span className="block truncate text-sm font-normal sm:text-base">{page}</span>}
          </span>
        </Link>
        <div className="flex shrink-0 items-center"><ProfileMenu user={user} onSignOut={signOut} /></div>
      </header>
      <CategoryStyles />
      <ConsentGate userId={user.id}><ActiveWorkout><Outlet /></ActiveWorkout></ConsentGate>
      <nav className="app-navigation fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-5 phone-landscape:max-w-none">
          {tabs.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              data-nav-style={NAV_STYLE}
              className={cn(
                "nav-tab group relative flex h-[72px] flex-col items-center text-xs font-medium transition-colors",
                NAV_STYLE === "block" ? "justify-center p-2" : "justify-center gap-1 text-muted-foreground",
              )}
              activeProps={{ className: "is-active" }}
            >
              {({ isActive }) =>
                NAV_STYLE === "block" ? (
                  <span
                    className={cn(
                      "flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl transition-colors",
                      isActive
                        ? "bg-brand-blue text-primary-foreground shadow-sm"
                        : "text-muted-foreground",
                    )}
                  >
                    <span className="flex h-9 items-center justify-center">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span data-navlabel>{t(label)}</span>
                  </span>
                ) : (
                  <>
                    <span
                      className={cn(
                        "flex h-9 w-16 items-center justify-center rounded-full transition-colors",
                        isActive ? "bg-brand-blue" : "bg-transparent",
                      )}
                    >
                      <Icon
                        className={cn("h-6 w-6", isActive ? "text-primary-foreground" : "text-muted-foreground")}
                      />
                    </span>
                    <span data-navlabel className={cn(isActive ? "font-semibold text-brand-blue" : "text-muted-foreground")}>
                      {t(label)}
                    </span>
                  </>
                )
              }
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
