import { expect, test } from "vitest";
import {
  currentStep,
  finish,
  isStale,
  logSet,
  type SetEntry,
  skipExercise,
  startSession,
  WORKOUTS,
} from "../src/index";

const s0 = startSession({ id: "s", workout: "A", day: "2026-12-28", now: 0 });
const set = (exerciseIndex: number, setIndex: number, id = `${exerciseIndex}-${setIndex}`): SetEntry => ({
  id,
  exerciseIndex,
  setIndex,
  amount: 10,
  loadKg: null,
  effort: "2-3",
  loggedAt: 1,
});

test("advances set, then exercise", () => {
  const s1 = logSet(s0, set(0, 0));
  expect(currentStep(s1)).toEqual({ exerciseIndex: 0, setIndex: 1 });
  expect(currentStep(logSet(s1, set(0, 1)))).toEqual({ exerciseIndex: 1, setIndex: 0 });
});

test("double tap logs a single set", () => {
  const s1 = logSet(logSet(s0, set(0, 0, "x")), set(0, 0, "y"));
  expect(s1.sets).toHaveLength(1);
});

test("skipping moves to the next exercise", () => {
  expect(currentStep(skipExercise(s0, 0))).toEqual({ exerciseIndex: 1, setIndex: 0 });
});

test("skipping twice counts once", () => {
  expect(skipExercise(skipExercise(s0, 0), 0).skipped).toEqual([0]);
});

test("there is no step left after the last set", () => {
  let s = s0;
  WORKOUTS.A.forEach((exercise, e) => {
    for (let i = 0; i < exercise.sets; i++) s = logSet(s, set(e, i));
  });
  expect(s.sets).toHaveLength(12);
  expect(currentStep(s)).toBeNull();
});

test("keeps the start day after midnight", () => {
  expect(finish(s0, 90_000_000).day).toBe("2026-12-28");
});

test("finished session accepts no more sets", () => {
  expect(logSet(finish(s0, 5, "tired"), set(0, 0)).sets).toHaveLength(0);
});

test("finishing twice keeps the first end", () => {
  const s = finish(finish(s0, 5, "tired"), 9);
  expect(s.finishedAt).toBe(5);
  expect(s.stopReason).toBe("tired");
});

test("stale after 12 h without activity", () => {
  const h = 3_600_000;
  const active = logSet(s0, { ...set(0, 0), loggedAt: 5 * h });
  expect(isStale(s0, 12 * h)).toBe(true);
  expect(isStale(active, 12 * h)).toBe(false); // última série às 5 h
  expect(isStale(finish(s0, 1), 12 * h)).toBe(false);
});
