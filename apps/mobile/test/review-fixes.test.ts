import { currentStep, type Session, uuidv7, WORKOUTS } from "@kaizen/core";
import { beforeEach, expect, test } from "vitest";

import {
  findOpenSession,
  finishedWorkoutOn,
  hasWarningSign,
  lastFinishedWorkout,
  lastPainDay,
  saveSession,
  saveWarningSign,
} from "../src/db/repositories";
import { type Db, migrate } from "../src/db/schema";
import { createWorkoutFlow, resumeSession } from "../src/workout/workoutFlow";
import { memoryDb } from "./memoryDb";

const HOUR = 3_600_000;
const SET = { amount: 10, loadKg: null, effort: "2-3" } as const;
const MONDAY = "2026-12-28";

let db: Db;
let clock: number;
let counter: number;
let flow: ReturnType<typeof createWorkoutFlow>;
let restStarts: number;

beforeEach(() => {
  db = memoryDb();
  migrate(db);
  clock = 1000;
  counter = 0;
  restStarts = 0;
  flow = createWorkoutFlow({
    db,
    now: () => clock,
    newId: () => uuidv7(clock, new Uint8Array(10).fill(++counter)),
    rest: { start: () => void restStarts++, cancel: () => {} },
  });
});

function logAll(from: Session): Session {
  let s = from;
  while (currentStep(s)) s = flow.log(s, SET);
  return s;
}

test("a stale screen cannot reopen a finished workout", () => {
  const old = flow.begin(MONDAY);
  const done = logAll(old);
  clock += 1;
  flow.log(old, SET);
  expect(findOpenSession(db)).toBeNull();
  expect(db.all("SELECT finished_at FROM workout", [])).toEqual([{ finished_at: done.finishedAt }]);
});

test("an open workout with nothing left to do is finished, not resumed", () => {
  const s = flow.begin(MONDAY);
  const allSkipped = { ...flow.log(s, SET), skipped: WORKOUTS.A.map((_, i) => i) };
  saveSession(db, allSkipped, clock);
  expect(resumeSession(db, clock)).toBeNull();
  expect(lastFinishedWorkout(db)).toBe("A");
});

test("a screen left open overnight does not log into yesterday", () => {
  const s = flow.log(flow.begin(MONDAY), SET);
  const lastSetAt = clock;
  clock += 24 * HOUR;
  const after = flow.log(s, SET);
  expect(after.sets).toHaveLength(1);
  expect(after.finishedAt).toBe(lastSetAt);
  expect(restStarts).toBe(1);
  expect(findOpenSession(db)).toBeNull();
});

test("skipping on a stale screen also closes it", () => {
  const s = flow.log(flow.begin(MONDAY), SET);
  clock += 24 * HOUR;
  expect(flow.skip(s).skipped).toEqual([]);
  expect(findOpenSession(db)).toBeNull();
});

test("resuming closes a forgotten workout, so the next one is right", () => {
  flow.log(flow.begin(MONDAY), SET);
  clock += 48 * HOUR;
  expect(resumeSession(db, clock)).toBeNull();
  expect(lastFinishedWorkout(db)).toBe("A");
});

test("knows whether a workout was done on a day", () => {
  expect(finishedWorkoutOn(db, MONDAY)).toBe(false);
  const s = flow.log(flow.begin(MONDAY), SET);
  expect(finishedWorkoutOn(db, MONDAY)).toBe(false);
  flow.stop(s, "time");
  expect(finishedWorkoutOn(db, MONDAY)).toBe(true);
  expect(finishedWorkoutOn(db, "2026-12-29")).toBe(false);
});

test("a warning sign is recorded even with no sets done", () => {
  flow.stop(flow.begin(MONDAY), "warning-sign");
  expect(findOpenSession(db)).toBeNull();
  saveWarningSign(db, { id: uuidv7(clock, new Uint8Array(10)), day: MONDAY }, clock);
  expect(hasWarningSign(db, MONDAY)).toBe(true);
  expect(hasWarningSign(db, "2026-12-29")).toBe(false);
  expect(lastPainDay(db, ["knee"])).toBeNull();
});
