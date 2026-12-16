import { describe, expect, it } from "vitest";

import { computeWorkoutStats, formatDuration, workoutSchema } from "@/lib/workouts";

const workout = (id: string, workoutDate: string, durationMinutes: number, createdAt: string) => ({
  id,
  title: `Workout ${id}`,
  workoutDate,
  durationMinutes,
  createdAt,
});

describe("overview stats", () => {
  it("counts workouts, sums duration and picks the latest session by date", () => {
    const stats = computeWorkoutStats([
      workout("a", "2026-12-01", 45, "2026-12-01T10:00:00Z"),
      workout("b", "2026-12-14", 60, "2026-12-10T10:00:00Z"),
      workout("c", "2026-12-07", 30, "2026-12-15T10:00:00Z"),
    ]);
    expect(stats.totalWorkouts).toBe(3);
    expect(stats.totalMinutes).toBe(135);
    expect(stats.mostRecent?.id).toBe("b");
  });

  it("breaks a same-day tie with the session saved last", () => {
    const stats = computeWorkoutStats([
      workout("morning", "2026-12-14", 30, "2026-12-14T07:00:00Z"),
      workout("evening", "2026-12-14", 30, "2026-12-14T19:00:00Z"),
    ]);
    expect(stats.mostRecent?.id).toBe("evening");
  });

  it("is empty when nothing is logged", () => {
    expect(computeWorkoutStats([])).toEqual({
      totalWorkouts: 0,
      totalMinutes: 0,
      mostRecent: null,
    });
  });

  it("shows durations in hours and minutes", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(120)).toBe("2 h");
    expect(formatDuration(135)).toBe("2 h 15 min");
  });
});

describe("workout form rules", () => {
  const valid = {
    title: "Leg day",
    workoutDate: "2026-12-16",
    durationMinutes: 50,
    category: "Strength",
    notes: "",
    exercises: [{ name: "Squat", sets: 5, reps: 5, weight: 100 }],
  };

  it("accepts a complete workout", () => {
    expect(workoutSchema.safeParse(valid).success).toBe(true);
  });

  it("requires at least one exercise", () => {
    expect(workoutSchema.safeParse({ ...valid, exercises: [] }).success).toBe(false);
  });

  it("rejects a blank title, a zero duration and a negative weight", () => {
    expect(workoutSchema.safeParse({ ...valid, title: "   " }).success).toBe(false);
    expect(workoutSchema.safeParse({ ...valid, durationMinutes: 0 }).success).toBe(false);
    expect(
      workoutSchema.safeParse({
        ...valid,
        exercises: [{ name: "Squat", sets: 5, reps: 5, weight: -1 }],
      }).success,
    ).toBe(false);
  });
});
