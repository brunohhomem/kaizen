import { currentStep, type Session, uuidv7, WORKOUTS } from "@kaizen/core";
import { beforeEach, expect, test } from "vitest";

import { findOpenSession, lastFinishedWorkout } from "../src/db/repositories";
import { type Db, migrate } from "../src/db/schema";
import { createWorkoutFlow, type RestPort } from "../src/workout/workoutFlow";
import { memoryDb } from "./memoryDb";

const HOUR = 3_600_000;
const SET = { amount: 10, loadKg: null, effort: "2-3" } as const;

let db: Db;
let clock: number;
let counter: number;
let restCalls: string[];

function flowWith(rest: Partial<RestPort> = {}) {
  return createWorkoutFlow({
    db,
    now: () => clock,
    newId: () => uuidv7(clock, new Uint8Array(10).fill(++counter)),
    rest: {
      start: (seconds, nextLabel) => void restCalls.push(`start ${seconds} ${nextLabel}`),
      cancel: () => void restCalls.push("cancel"),
      ...rest,
    },
  });
}

beforeEach(() => {
  db = memoryDb();
  migrate(db);
  clock = 1000;
  counter = 0;
  restCalls = [];
});

const setsInDb = () => db.all<{ n: number }>("SELECT count(*) AS n FROM set_log", [])[0]!.n;

test("the set is saved before the rest starts", () => {
  let savedWhenRestStarted = -1;
  const flow = flowWith({ start: () => void (savedWhenRestStarted = setsInDb()) });
  flow.log(flow.begin("2026-12-28"), SET);
  expect(savedWhenRestStarted).toBe(1);
});

test("rest announces what comes next", () => {
  const flow = flowWith();
  const s = flow.log(flow.begin("2026-12-28"), SET);
  flow.log(s, SET);
  expect(restCalls).toEqual([
    "start 90 Agachamento com kettlebell no peito · série 2",
    "start 90 Remada no TRX · série 1",
  ]);
});

test("the set survives a rest that fails to start", () => {
  const flow = flowWith({
    start: () => {
      throw new Error("no permission");
    },
  });
  const s = flow.log(flow.begin("2026-12-28"), SET);
  expect(s.sets).toHaveLength(1);
  expect(setsInDb()).toBe(1);
});

function logAll(flow: ReturnType<typeof flowWith>, from: Session): Session {
  let s = from;
  while (currentStep(s)) s = flow.log(s, SET);
  return s;
}

test("the last set ends the workout and starts no rest", () => {
  const flow = flowWith();
  const s = logAll(flow, flow.begin("2026-12-28"));
  expect(s.finishedAt).toBe(clock);
  expect(s.stopReason).toBeNull();
  expect(findOpenSession(db)).toBeNull();
  expect(lastFinishedWorkout(db)).toBe("A");
  expect(restCalls.filter((c) => c.startsWith("start"))).toHaveLength(11);
  expect(restCalls.at(-1)).toBe("cancel");
});

test("skipping the last exercise ends the workout", () => {
  const flow = flowWith();
  let s = flow.log(flow.begin("2026-12-28"), SET);
  for (let i = 0; i < WORKOUTS.A.length; i++) s = flow.skip(s);
  expect(s.finishedAt).toBe(clock);
  expect(findOpenSession(db)).toBeNull();
  expect(lastFinishedWorkout(db)).toBe("A");
});

test("skipping everything discards the workout", () => {
  const flow = flowWith();
  let s = flow.begin("2026-12-28");
  for (let i = 0; i < WORKOUTS.A.length; i++) s = flow.skip(s);
  expect(findOpenSession(db)).toBeNull();
  expect(db.all("SELECT id FROM workout WHERE deleted_at IS NULL", [])).toEqual([]);
});

test("stopping saves the reason and cancels the rest", () => {
  const flow = flowWith();
  flow.stop(flow.log(flow.begin("2026-12-28"), SET), "tired");
  expect(restCalls.at(-1)).toBe("cancel");
  expect(db.all("SELECT stop_reason FROM workout", [])).toEqual([{ stop_reason: "tired" }]);
  expect(findOpenSession(db)).toBeNull();
});

test("beginning twice keeps a single workout", () => {
  const flow = flowWith();
  const s = flow.log(flow.begin("2026-12-28"), SET);
  expect(flow.begin("2026-12-28")).toEqual(s);
});

test("the queue moves to B after A", () => {
  const flow = flowWith();
  logAll(flow, flow.begin("2026-12-28"));
  expect(flow.begin("2026-12-30").workout).toBe("B");
});

test("a recent open workout is resumed", () => {
  const flow = flowWith();
  const s = flow.log(flow.begin("2026-12-28"), SET);
  clock += 2 * HOUR;
  expect(flow.resume()).toEqual(s);
});

test("a forgotten workout ends at its last set", () => {
  const flow = flowWith();
  clock = 5000;
  flow.log(flow.begin("2026-12-28"), SET);
  clock += 13 * HOUR;
  expect(flow.resume()).toBeNull();
  expect(db.all("SELECT finished_at, stop_reason FROM workout", [])).toEqual([
    { finished_at: 5000, stop_reason: "time" },
  ]);
});

test("a forgotten empty workout is discarded", () => {
  const flow = flowWith();
  flow.begin("2026-12-28");
  clock += 13 * HOUR;
  expect(flow.resume()).toBeNull();
  expect(db.all("SELECT id FROM workout WHERE deleted_at IS NULL", [])).toEqual([]);
});
