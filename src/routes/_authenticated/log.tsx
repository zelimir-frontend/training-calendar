import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Field, invalidProps } from "@/components/field";
import { Page, PageHeader, Panel } from "@/components/page";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createWorkout,
  MAX_EXERCISES,
  todayIsoDate,
  WORKOUT_CATEGORIES,
  workoutKeys,
  workoutSchema,
  type WorkoutFormValues,
} from "@/lib/workouts";

export const Route = createFileRoute("/_authenticated/log")({
  head: () => ({
    meta: [
      { title: "Log Workout — Training Calendar" },
      { name: "description", content: "Record a new workout session with its exercises." },
      { property: "og:title", content: "Log Workout — Training Calendar" },
      { property: "og:description", content: "Record a new workout session with its exercises." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LogWorkoutPage,
});

const EMPTY_EXERCISE = { name: "", sets: 3, reps: 10, weight: 0 };

const selectClassName =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs transition-colors focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden aria-invalid:border-destructive";

function LogWorkoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<WorkoutFormValues>({
    resolver: zodResolver(workoutSchema),
    defaultValues: {
      title: "",
      workoutDate: todayIsoDate(),
      category: "Strength",
      notes: "",
      exercises: [EMPTY_EXERCISE],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "exercises" });

  const save = useMutation({
    mutationFn: createWorkout,
    onSuccess: async (workoutId) => {
      await queryClient.invalidateQueries({ queryKey: workoutKeys.list() });
      toast.success("Workout saved");
      await navigate({ to: "/workouts/$workoutId", params: { workoutId } });
    },
  });

  const exercisesError = errors.exercises?.root?.message ?? errors.exercises?.message;

  return (
    <Page className="max-w-3xl">
      <PageHeader
        eyebrow="Log Workout"
        title="New session"
        description="Fill in what you did. You can add as many exercises as you need."
      />

      <form
        noValidate
        onSubmit={handleSubmit((values) => save.mutate(values))}
        className="grid gap-6"
      >
        <Panel className="grid gap-5 sm:grid-cols-2">
          <Field
            id="title"
            label="Title / focus"
            error={errors.title?.message}
            className="sm:col-span-2"
          >
            <Input
              id="title"
              placeholder="e.g. Upper body push"
              maxLength={100}
              autoComplete="off"
              {...invalidProps("title", errors.title?.message)}
              {...register("title")}
            />
          </Field>

          <Field id="workoutDate" label="Date" error={errors.workoutDate?.message}>
            <Input
              id="workoutDate"
              type="date"
              {...invalidProps("workoutDate", errors.workoutDate?.message)}
              {...register("workoutDate")}
            />
          </Field>

          <Field
            id="durationMinutes"
            label="Duration (minutes)"
            error={errors.durationMinutes?.message}
          >
            <Input
              id="durationMinutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={1440}
              step={1}
              placeholder="45"
              {...invalidProps("durationMinutes", errors.durationMinutes?.message)}
              {...register("durationMinutes", { valueAsNumber: true })}
            />
          </Field>

          <Field
            id="category"
            label="Category"
            error={errors.category?.message}
            className="sm:col-span-2"
          >
            <select
              id="category"
              className={selectClassName}
              {...invalidProps("category", errors.category?.message)}
              {...register("category")}
            >
              {WORKOUT_CATEGORIES.map((category) => (
                <option
                  key={category}
                  value={category}
                  className="bg-popover text-popover-foreground"
                >
                  {category}
                </option>
              ))}
            </select>
          </Field>

          <Field
            id="notes"
            label="Notes"
            error={errors.notes?.message}
            hint="Optional — how it felt, what to change next time."
            className="sm:col-span-2"
          >
            <Textarea
              id="notes"
              rows={3}
              maxLength={2000}
              {...invalidProps("notes", errors.notes?.message)}
              {...register("notes")}
            />
          </Field>
        </Panel>

        <Panel>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              Exercises{" "}
              <span className="font-mono text-sm text-muted-foreground">({fields.length})</span>
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={fields.length >= MAX_EXERCISES}
              onClick={() => append(EMPTY_EXERCISE)}
            >
              <Plus aria-hidden="true" />
              Add exercise
            </Button>
          </div>

          {exercisesError ? (
            <p role="alert" className="mb-4 text-sm text-destructive">
              {exercisesError}
            </p>
          ) : null}

          <ol className="grid gap-4">
            {fields.map((field, index) => {
              const rowErrors = errors.exercises?.[index];
              const prefix = `exercise-${index}`;
              return (
                <li key={field.id} className="animate-rise rounded-lg border bg-surface-raised p-4">
                  <fieldset>
                    <legend className="sr-only">Exercise {index + 1}</legend>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
                        Exercise {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="-mr-2 text-muted-foreground hover:text-destructive"
                        disabled={fields.length === 1}
                        onClick={() => remove(index)}
                      >
                        <Trash2 aria-hidden="true" />
                        Remove<span className="sr-only"> exercise {index + 1}</span>
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_5.5rem_7rem]">
                      <Field
                        id={`${prefix}-name`}
                        label="Exercise name"
                        error={rowErrors?.name?.message}
                        className="col-span-3 sm:col-span-1"
                      >
                        <Input
                          id={`${prefix}-name`}
                          placeholder="e.g. Bench press"
                          maxLength={100}
                          autoComplete="off"
                          {...invalidProps(`${prefix}-name`, rowErrors?.name?.message)}
                          {...register(`exercises.${index}.name`)}
                        />
                      </Field>
                      <Field id={`${prefix}-sets`} label="Sets" error={rowErrors?.sets?.message}>
                        <Input
                          id={`${prefix}-sets`}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={100}
                          step={1}
                          {...invalidProps(`${prefix}-sets`, rowErrors?.sets?.message)}
                          {...register(`exercises.${index}.sets`, { valueAsNumber: true })}
                        />
                      </Field>
                      <Field id={`${prefix}-reps`} label="Reps" error={rowErrors?.reps?.message}>
                        <Input
                          id={`${prefix}-reps`}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={1000}
                          step={1}
                          {...invalidProps(`${prefix}-reps`, rowErrors?.reps?.message)}
                          {...register(`exercises.${index}.reps`, { valueAsNumber: true })}
                        />
                      </Field>
                      <Field
                        id={`${prefix}-weight`}
                        label="Weight (kg)"
                        error={rowErrors?.weight?.message}
                      >
                        <Input
                          id={`${prefix}-weight`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={2000}
                          step="any"
                          {...invalidProps(`${prefix}-weight`, rowErrors?.weight?.message)}
                          {...register(`exercises.${index}.weight`, { valueAsNumber: true })}
                        />
                      </Field>
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
        </Panel>

        {save.isError ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive-soft p-4 text-sm"
          >
            {save.error.message}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => void navigate({ to: "/workouts" })}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? <Spinner size="sm" label="Saving…" /> : null}
            {save.isPending ? "Saving…" : "Save workout"}
          </Button>
        </div>
      </form>
    </Page>
  );
}
