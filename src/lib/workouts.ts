import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";

export const WORKOUT_CATEGORIES = [
  "Strength",
  "Cardio",
  "HIIT",
  "Mobility",
  "Sport",
  "Other",
] as const;

export const MAX_EXERCISES = 50;

const wholeNumber = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} is required` })
    .int({ error: `${label} must be a whole number` })
    .min(min, { error: `${label} must be at least ${min}` })
    .max(max, { error: `${label} must be ${max} or less` });

export const exerciseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Exercise name is required" })
    .max(100, { error: "Exercise name must be 100 characters or less" }),
  sets: wholeNumber("Sets", 1, 100),
  reps: wholeNumber("Reps", 1, 1000),
  weight: z
    .number({ error: "Weight is required (use 0 for bodyweight)" })
    .min(0, { error: "Weight cannot be negative" })
    .max(2000, { error: "Weight must be 2000 kg or less" }),
});

export const workoutSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: "Title is required" })
    .max(100, { error: "Title must be 100 characters or less" }),
  workoutDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Date is required" })
    .refine((value) => !Number.isNaN(parseISO(value).getTime()), { error: "Enter a valid date" }),
  durationMinutes: wholeNumber("Duration", 1, 1440),
  category: z.enum(WORKOUT_CATEGORIES, { error: "Choose a category" }),
  notes: z.string().trim().max(2000, { error: "Notes must be 2000 characters or less" }),
  exercises: z
    .array(exerciseSchema)
    .min(1, { error: "Add at least one exercise" })
    .max(MAX_EXERCISES, { error: `A workout can have at most ${MAX_EXERCISES} exercises` }),
});

export type WorkoutFormValues = z.infer<typeof workoutSchema>;

export type WorkoutSummary = {
  id: string;
  title: string;
  workoutDate: string;
  durationMinutes: number;
  category: string;
  createdAt: string;
  exerciseCount: number;
};

export type WorkoutExercise = {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight: number;
};

export type WorkoutDetail = Omit<WorkoutSummary, "exerciseCount"> & {
  notes: string;
  exercises: WorkoutExercise[];
};

export type WorkoutStats = {
  totalWorkouts: number;
  totalMinutes: number;
  mostRecent: Pick<WorkoutSummary, "id" | "title" | "workoutDate" | "createdAt"> | null;
};

/** Totals for the Overview page. The most recent session is the latest by date, then by save time. */
export function computeWorkoutStats(
  workouts: ReadonlyArray<
    Pick<WorkoutSummary, "id" | "title" | "workoutDate" | "createdAt" | "durationMinutes">
  >,
): WorkoutStats {
  let totalMinutes = 0;
  let mostRecent: WorkoutStats["mostRecent"] = null;
  for (const workout of workouts) {
    totalMinutes += workout.durationMinutes;
    if (
      !mostRecent ||
      workout.workoutDate > mostRecent.workoutDate ||
      (workout.workoutDate === mostRecent.workoutDate && workout.createdAt > mostRecent.createdAt)
    ) {
      mostRecent = workout;
    }
  }
  return { totalWorkouts: workouts.length, totalMinutes, mostRecent };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function formatWorkoutDate(isoDate: string, pattern = "EEE, MMM d, yyyy"): string {
  const date = parseISO(isoDate);
  return Number.isNaN(date.getTime()) ? isoDate : format(date, pattern);
}

export function formatWeight(weight: number): string {
  return weight === 0 ? "Bodyweight" : `${Number(weight.toFixed(2))} kg`;
}

export function todayIsoDate(): string {
  return format(new Date(), "yyyy-MM-dd");
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Thrown for failed Supabase calls; the message is safe to show. */
export class WorkoutDataError extends Error {}

function fail(action: string, cause: { message: string }): never {
  console.warn(`[workouts] ${action} failed: ${cause.message}`);
  throw new WorkoutDataError(`We couldn't ${action}. Check your connection and try again.`);
}

export const workoutKeys = {
  all: ["workouts"] as const,
  list: () => ["workouts", "list"] as const,
  detail: (id: string) => ["workouts", "detail", id] as const,
};

export const workoutsQueryOptions = () =>
  queryOptions({
    queryKey: workoutKeys.list(),
    queryFn: async (): Promise<WorkoutSummary[]> => {
      const { data, error } = await supabase
        .from("workouts")
        .select(
          "id, title, workout_date, duration_minutes, category, created_at, workout_exercises(count)",
        )
        .order("workout_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) fail("load your workouts", error);
      return data.map((row) => ({
        id: row.id,
        title: row.title,
        workoutDate: row.workout_date,
        durationMinutes: row.duration_minutes,
        category: row.category,
        createdAt: row.created_at,
        exerciseCount: row.workout_exercises[0]?.count ?? 0,
      }));
    },
  });

export const workoutQueryOptions = (id: string) =>
  queryOptions({
    queryKey: workoutKeys.detail(id),
    queryFn: async (): Promise<WorkoutDetail> => {
      if (!UUID_PATTERN.test(id)) throw notFound();
      const { data, error } = await supabase
        .from("workouts")
        .select(
          "id, title, workout_date, duration_minutes, category, notes, created_at, workout_exercises(id, name, sets, reps, weight, position)",
        )
        .eq("id", id)
        .maybeSingle();
      if (error) fail("load this workout", error);
      if (!data) throw notFound();
      return {
        id: data.id,
        title: data.title,
        workoutDate: data.workout_date,
        durationMinutes: data.duration_minutes,
        category: data.category,
        notes: data.notes,
        createdAt: data.created_at,
        exercises: [...data.workout_exercises]
          .sort((a, b) => a.position - b.position)
          .map(({ id: exerciseId, name, sets, reps, weight }) => ({
            id: exerciseId,
            name,
            sets,
            reps,
            weight,
          })),
      };
    },
    retry: false,
  });

/** Saves the workout and its exercises in one database transaction. Returns the new workout id. */
export async function createWorkout(values: WorkoutFormValues): Promise<string> {
  const { data, error } = await supabase.rpc("create_workout", {
    p_title: values.title,
    p_workout_date: values.workoutDate,
    p_duration_minutes: values.durationMinutes,
    p_category: values.category,
    p_notes: values.notes,
    p_exercises: values.exercises,
  });
  if (error) fail("save this workout", error);
  return data;
}

export async function deleteWorkout(id: string): Promise<void> {
  const { error } = await supabase.from("workouts").delete().eq("id", id);
  if (error) fail("delete this workout", error);
}
