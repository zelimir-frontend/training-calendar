import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Dumbbell, PlusCircle } from "lucide-react";

import { EmptyState, Page, PageHeader, RouteError } from "@/components/page";
import { LoadingBlock } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { formatDuration, formatWorkoutDate, workoutsQueryOptions } from "@/lib/workouts";

export const Route = createFileRoute("/_authenticated/workouts/")({
  head: () => ({
    meta: [
      { title: "Workouts — Training Calendar" },
      { name: "description", content: "All your saved workout sessions, newest first." },
      { property: "og:title", content: "Workouts — Training Calendar" },
      { property: "og:description", content: "All your saved workout sessions, newest first." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(workoutsQueryOptions()),
  pendingMs: 0,
  pendingComponent: () => (
    <Page>
      <LoadingBlock label="Loading your workouts…" />
    </Page>
  ),
  errorComponent: RouteError,
  notFoundComponent: () => (
    <Page>
      <p className="text-muted-foreground">This page doesn't exist.</p>
    </Page>
  ),
  component: WorkoutsPage,
});

function WorkoutsPage() {
  const { data: workouts } = useSuspenseQuery(workoutsQueryOptions());

  return (
    <Page>
      <PageHeader
        eyebrow="Workouts"
        title="Your sessions"
        description={
          workouts.length > 0
            ? `${workouts.length} saved ${workouts.length === 1 ? "workout" : "workouts"}, newest first. Select one to see every detail.`
            : "Everything you log shows up here."
        }
        actions={
          <Button asChild>
            <Link to="/log">
              <PlusCircle aria-hidden="true" />
              Log workout
            </Link>
          </Button>
        }
      />

      {workouts.length === 0 ? (
        <EmptyState
          icon={<Dumbbell aria-hidden="true" />}
          title="No workouts yet"
          description="Log your first session and it will appear here with all of its exercises."
          action={
            <Button asChild>
              <Link to="/log">Log your first workout</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {workouts.map((workout) => (
            <li key={workout.id}>
              <Link
                to="/workouts/$workoutId"
                params={{ workoutId: workout.id }}
                className="lift grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl border bg-card p-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden sm:p-5"
              >
                <span className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-secondary py-2 font-mono">
                  <span className="text-[10px] tracking-widest text-muted-foreground uppercase">
                    {formatWorkoutDate(workout.workoutDate, "MMM")}
                  </span>
                  <span className="text-xl leading-tight font-medium">
                    {formatWorkoutDate(workout.workoutDate, "d")}
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{workout.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                      {workout.category}
                    </span>
                    <span>{formatDuration(workout.durationMinutes)}</span>
                    <span>
                      {workout.exerciseCount}{" "}
                      {workout.exerciseCount === 1 ? "exercise" : "exercises"}
                    </span>
                    <span className="hidden sm:inline">
                      {formatWorkoutDate(workout.workoutDate, "EEEE, yyyy")}
                    </span>
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
