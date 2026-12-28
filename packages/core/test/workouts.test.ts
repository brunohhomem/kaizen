import { expect, test } from "vitest";
import { nextWorkout, WORKOUTS } from "../src/index";

test("queue alternates and starts at A", () => {
  expect(nextWorkout(null)).toBe("A");
  expect(nextWorkout("A")).toBe("B");
  expect(nextWorkout("B")).toBe("A");
});

test("every exercise has 2 sets and 90s rest", () => {
  for (const e of [...WORKOUTS.A, ...WORKOUTS.B]) {
    expect(e.sets).toBe(2);
    expect(e.restSeconds).toBe(90);
  }
  expect(WORKOUTS.A).toHaveLength(6);
  expect(WORKOUTS.B).toHaveLength(6);
});

test("slugs are unique, because history is looked up by slug", () => {
  const slugs = [...WORKOUTS.A, ...WORKOUTS.B].map((e) => e.slug);
  expect(new Set(slugs).size).toBe(12);
});

test("holds are timed and the rest are counted", () => {
  const all = [...WORKOUTS.A, ...WORKOUTS.B];
  const timed = all.filter((e) => e.target.kind === "seconds");
  expect(timed.map((e) => e.slug)).toEqual(["plank", "bar-hang"]);
  for (const e of timed) expect(e.target).toEqual({ kind: "seconds", min: 15, max: 45 });
  for (const e of all.filter((e) => e.target.kind === "reps")) {
    expect(e.target).toEqual({ kind: "reps", min: 8, max: 15 });
  }
});

test("only free-weight exercises ask for load, and one-sided ones are marked", () => {
  const all = [...WORKOUTS.A, ...WORKOUTS.B];
  expect(all.filter((e) => e.usesLoad).map((e) => e.slug)).toEqual([
    "goblet-squat",
    "romanian-deadlift",
    "overhead-press",
    "one-arm-row",
    "floor-press",
    "lateral-raise",
  ]);
  expect(all.filter((e) => e.perSide).map((e) => e.slug)).toEqual(["trx-lunge", "one-arm-row"]);
  expect(all.filter((e) => e.pair).map((e) => e.slug)).toEqual([
    "romanian-deadlift",
    "overhead-press",
    "floor-press",
    "lateral-raise",
  ]);
});
