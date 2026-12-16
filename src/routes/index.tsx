import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Dumbbell, PlusCircle, Timer, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { Page, Panel } from "@/components/page";
import { LoadingBlock } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  computeWorkoutStats,
  formatDuration,
  formatWorkoutDate,
  workoutsQueryOptions,
} from "@/lib/workouts";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — Training Calendar" },
      {
        name: "description",
        content:
          "A simple personal workout tracker: log sessions with exercises, sets, reps and weights, then review them any time.",
      },
      { property: "og:title", content: "Training Calendar — personal workout tracker" },
      {
        property: "og:description",
        content: "Log sessions with exercises, sets, reps and weights, then review them any time.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const { user, ready } = useAuth();

  return (
    <Page>
      <section className="mb-10">
        <p className="mb-3 font-mono text-xs tracking-widest text-primary uppercase">Overview</p>
        <h1 className="max-w-2xl text-4xl font-semibold text-balance sm:text-5xl">
          Every session, logged and easy to find.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Training Calendar is your personal workout log. Record what you did — exercises, sets,
          reps and weights — and look back at any session whenever you need it.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/log">
              <PlusCircle aria-hidden="true" />
              Log a workout
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/workouts">
              <Dumbbell aria-hidden="true" />
              View workouts
            </Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="stats-heading" className="mb-10">
        <h2 id="stats-heading" className="mb-4 text-sm font-medium text-muted-foreground">
          Your training so far
        </h2>
        {!ready ? (
          <Panel>
            <LoadingBlock label="Loading your stats…" />
          </Panel>
        ) : user ? (
          <Stats />
        ) : (
          <Panel className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold">Sign in to see your stats</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Your workouts are private to your account. Sign in or create an account to start
                logging.
              </p>
            </div>
            <Button asChild className="shrink-0">
              <Link to="/account">
                Sign in or sign up
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </Panel>
        )}
      </section>

      <section aria-labelledby="quick-heading">
        <h2 id="quick-heading" className="mb-4 text-sm font-medium text-muted-foreground">
          Quick navigation
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <QuickLink
            to="/log"
            icon={<PlusCircle aria-hidden="true" />}
            title="Log Workout"
            description="Add a new session with its exercises."
          />
          <QuickLink
            to="/workouts"
            icon={<Dumbbell aria-hidden="true" />}
            title="Workouts"
            description="Browse saved sessions and open the details."
          />
          <QuickLink
            to="/account"
            icon={<UserRound aria-hidden="true" />}
            title="Account"
            description="Sign in, sign out or manage your account."
          />
        </div>
      </section>
    </Page>
  );
}

function Stats() {
  const { data, isPending, isError, refetch, isRefetching } = useQuery(workoutsQueryOptions());

  if (isPending) {
    return (
      <Panel>
        <LoadingBlock label="Loading your stats…" />
      </Panel>
    );
  }

  if (isError) {
    return (
      <Panel className="border-destructive/40 bg-destructive-soft">
        <div role="alert">
          <h3 className="font-semibold">We couldn't load your stats</h3>
          <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
        </div>
        <Button
          className="mt-4"
          variant="outline"
          disabled={isRefetching}
          onClick={() => void refetch()}
        >
          Try again
        </Button>
      </Panel>
    );
  }

  const stats = computeWorkoutStats(data);

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard
        icon={<Dumbbell aria-hidden="true" />}
        label="Total workouts"
        value={String(stats.totalWorkouts)}
      />
      <StatCard
        icon={<Timer aria-hidden="true" />}
        label="Total duration"
        value={formatDuration(stats.totalMinutes)}
      />
      {stats.mostRecent ? (
        <Link
          to="/workouts/$workoutId"
          params={{ workoutId: stats.mostRecent.id }}
          className="lift rounded-xl border bg-card p-5 shadow-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          <StatBody
            icon={<CalendarDays aria-hidden="true" />}
            label="Most recent session"
            value={formatWorkoutDate(stats.mostRecent.workoutDate, "MMM d, yyyy")}
            detail={stats.mostRecent.title}
          />
        </Link>
      ) : (
        <StatCard
          icon={<CalendarDays aria-hidden="true" />}
          label="Most recent session"
          value="—"
          detail="No workouts logged yet"
        />
      )}
    </div>
  );
}

type StatProps = { icon: ReactNode; label: string; value: string; detail?: string };

function StatCard(props: StatProps) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-card">
      <StatBody {...props} />
    </div>
  );
}

function StatBody({ icon, label, value, detail }: StatProps) {
  return (
    <>
      <div className="flex items-center gap-2 text-sm text-muted-foreground [&_svg]:size-4 [&_svg]:text-primary">
        {icon}
        {label}
      </div>
      <p className="mt-3 font-mono text-3xl font-medium tracking-tight">{value}</p>
      {detail ? <p className="mt-1 truncate text-sm text-muted-foreground">{detail}</p> : null}
    </>
  );
}

function QuickLink({
  to,
  icon,
  title,
  description,
}: {
  to: "/log" | "/workouts" | "/account";
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      to={to}
      className="lift group flex items-start gap-3 rounded-xl border bg-card p-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground [&_svg]:size-4">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 font-semibold">
          {title}
          <ArrowRight
            className="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
            aria-hidden="true"
          />
        </span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{description}</span>
      </span>
    </Link>
  );
}
