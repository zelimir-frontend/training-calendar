import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Tag, Timer, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { EmptyState, Page, Panel, RouteError } from "@/components/page";
import { LoadingBlock, Spinner } from "@/components/spinner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  deleteWorkout,
  formatDuration,
  formatWeight,
  formatWorkoutDate,
  workoutKeys,
  workoutQueryOptions,
} from "@/lib/workouts";

export const Route = createFileRoute("/_authenticated/workouts/$workoutId")({
  head: () => ({
    meta: [
      { title: "Workout details — Training Calendar" },
      { name: "description", content: "Full details of a saved workout session." },
      { property: "og:title", content: "Workout details — Training Calendar" },
      { property: "og:description", content: "Full details of a saved workout session." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(workoutQueryOptions(params.workoutId)),
  pendingMs: 0,
  pendingComponent: () => (
    <Page>
      <LoadingBlock label="Loading workout…" />
    </Page>
  ),
  errorComponent: RouteError,
  notFoundComponent: () => (
    <Page>
      <EmptyState
        icon={<CalendarDays aria-hidden="true" />}
        title="Workout not found"
        description="This workout doesn't exist or has been deleted."
        action={
          <Button asChild>
            <Link to="/workouts">Back to workouts</Link>
          </Button>
        }
      />
    </Page>
  ),
  component: WorkoutDetailPage,
});

function WorkoutDetailPage() {
  const { workoutId } = Route.useParams();
  const { data: workout } = useSuspenseQuery(workoutQueryOptions(workoutId));
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const remove = useMutation({
    mutationFn: () => deleteWorkout(workoutId),
    onSuccess: async () => {
      toast.success("Workout deleted");
      await navigate({ to: "/workouts", replace: true });
      queryClient.removeQueries({ queryKey: workoutKeys.detail(workoutId) });
      await queryClient.invalidateQueries({ queryKey: workoutKeys.list() });
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Page>
      <Link
        to="/workouts"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All workouts
      </Link>

      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="mb-2 font-mono text-xs tracking-widest text-primary uppercase">
            {workout.category}
          </p>
          <h1 className="text-3xl font-semibold wrap-break-word sm:text-4xl">{workout.title}</h1>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="shrink-0 self-start" disabled={remove.isPending}>
              {remove.isPending ? (
                <Spinner size="sm" label="Deleting…" />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              Delete workout
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this workout?</AlertDialogTitle>
              <AlertDialogDescription>
                “{workout.title}” and its {workout.exercises.length}{" "}
                {workout.exercises.length === 1 ? "exercise" : "exercises"} will be permanently
                deleted. This can't be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button
                variant="destructive"
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
              >
                Delete workout
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </header>

      <dl className="mb-6 grid gap-3 sm:grid-cols-3">
        <Fact icon={<CalendarDays aria-hidden="true" />} label="Date">
          {formatWorkoutDate(workout.workoutDate)}
        </Fact>
        <Fact icon={<Timer aria-hidden="true" />} label="Duration">
          {formatDuration(workout.durationMinutes)}
        </Fact>
        <Fact icon={<Tag aria-hidden="true" />} label="Category">
          {workout.category}
        </Fact>
      </dl>

      <Panel className="mb-6">
        <h2 className="mb-4 text-lg font-semibold">
          Exercises{" "}
          <span className="font-mono text-sm text-muted-foreground">
            ({workout.exercises.length})
          </span>
        </h2>
        {workout.exercises.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No exercises were logged for this workout.
          </p>
        ) : (
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-md text-left text-sm">
              <thead>
                <tr className="border-b text-xs tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-2 font-medium sm:px-6">
                    Exercise
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Sets
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Reps
                  </th>
                  <th scope="col" className="px-5 py-2 text-right font-medium sm:px-6">
                    Weight
                  </th>
                </tr>
              </thead>
              <tbody>
                {workout.exercises.map((exercise) => (
                  <tr key={exercise.id} className="border-b last:border-b-0">
                    <th scope="row" className="px-5 py-3 font-medium sm:px-6">
                      {exercise.name}
                    </th>
                    <td className="px-3 py-3 text-right font-mono">{exercise.sets}</td>
                    <td className="px-3 py-3 text-right font-mono">{exercise.reps}</td>
                    <td className="px-5 py-3 text-right font-mono sm:px-6">
                      {formatWeight(exercise.weight)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <h2 className="mb-3 text-lg font-semibold">Notes</h2>
        {workout.notes ? (
          <p className="wrap-break-word whitespace-pre-wrap text-muted-foreground">
            {workout.notes}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">No notes for this workout.</p>
        )}
      </Panel>
    </Page>
  );
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <dt className="flex items-center gap-2 text-sm text-muted-foreground [&_svg]:size-4 [&_svg]:text-primary">
        {icon}
        {label}
      </dt>
      <dd className="mt-1.5 font-medium">{children}</dd>
    </div>
  );
}
