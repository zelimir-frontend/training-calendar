import { Link } from "@tanstack/react-router";
import { CalendarCheck, Dumbbell, LayoutDashboard, PlusCircle, UserRound } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/log", label: "Log Workout", icon: PlusCircle, exact: false },
  { to: "/workouts", label: "Workouts", icon: Dumbbell, exact: false },
  { to: "/account", label: "Account", icon: UserRound, exact: false },
] as const;

export function AppNav() {
  const { user, ready } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5 font-semibold">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <CalendarCheck className="size-4.5" aria-hidden="true" />
            </span>
            <span className="truncate">Training Calendar</span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.exact }}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                activeProps={{ className: "bg-accent text-foreground" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <p
            className="hidden max-w-48 truncate text-xs text-muted-foreground lg:block"
            aria-live="polite"
          >
            {ready ? (user ? user.email : "Not signed in") : ""}
          </p>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                activeOptions={{ exact: item.exact }}
                className="flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors"
                activeProps={{ className: "text-primary" }}
              >
                <item.icon className="size-5" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
