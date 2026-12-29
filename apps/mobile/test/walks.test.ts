import { type Fix, uuidv7 } from "@kaizen/core";
import { beforeEach, expect, test } from "vitest";

import { cardioByDay, saveCardio } from "../src/db/repositories";
import { type Db, migrate } from "../src/db/schema";
import {
  addFixes,
  closeForgottenWalk,
  deleteWalk,
  finishWalk,
  openWalk,
  pauseWalk,
  recoverWalk,
  resumeWalk,
  startWalk,
  touchWalk,
  walkRoute,
} from "../src/db/walks";
import { memoryDb } from "./memoryDb";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = "2026-12-29";

let db: Db;
let counter = 0;
const newId = () => {
  counter += 1;
  return uuidv7(counter, new Uint8Array(10).fill(counter));
};
const fix = (at: number, lat: number): Fix => ({ at, lat, lng: 0, accuracy: 10 });
const start = (now = 0) => startWalk(db, { id: newId(), segmentId: newId(), day: DAY, now });
const row = () =>
  db.all<{ minutes: number; distance_m: number | null; ended_at: number }>(
    "SELECT minutes, distance_m, ended_at FROM cardio_log",
    [],
  )[0]!;

beforeEach(() => {
  counter = 0;
  db = memoryDb();
  migrate(db);
});

test("starting with a walk open gives back the open one", () => {
  const first = start();
  expect(start(MIN)).toEqual(first);
  expect(db.all("SELECT 1 FROM cardio_log", [])).toHaveLength(1);
});

test("killed at 20 min and reopened 3 h later: the gap is a pause, and the end is the last record", () => {
  const walk = start();
  addFixes(db, walk.segments[0]!.id, [fix(0, 0), fix(10 * MIN, 0.005)], newId, 10 * MIN);
  addFixes(db, walk.segments[0]!.id, [fix(20 * MIN, 0.01)], newId, 20 * MIN);

  const recovered = recoverWalk(db, 3 * HOUR)!;
  expect(recovered.endedAt).toBeNull();
  expect(recovered.segments.map((s) => s.endedAt)).toEqual([20 * MIN]);

  finishWalk(db, walk.id, 3 * HOUR);
  expect(row()).toMatchObject({ minutes: 20, ended_at: 20 * MIN });
  expect(row().distance_m).toBeCloseTo(1112, 0);
});

test("after 12 h without activity the walk ends by itself at the last record", () => {
  start();
  touchWalk(db, 5 * MIN);
  expect(recoverWalk(db, 5 * MIN + 12 * HOUR)).toBeNull();
  expect(openWalk(db)).toBeNull();
  expect(row()).toMatchObject({ minutes: 5, ended_at: 5 * MIN });
});

test("a paused walk also ends by itself after 12 h", () => {
  const walk = start();
  pauseWalk(db, walk.id, 7 * MIN, 7 * MIN);
  expect(recoverWalk(db, 13 * HOUR)).toBeNull();
  expect(row()).toMatchObject({ minutes: 7, ended_at: 7 * MIN });
});

test("a walk forgotten with the app alive ends too, and a recent one stays", () => {
  start();
  touchWalk(db, 5 * MIN);
  closeForgottenWalk(db, 11 * HOUR);
  expect(openWalk(db)!.segments[0]!.endedAt).toBeNull();
  closeForgottenWalk(db, 13 * HOUR);
  expect(openWalk(db)).toBeNull();
  expect(row()).toMatchObject({ minutes: 5, ended_at: 5 * MIN });
});

test("a restart within a minute keeps the walk running", () => {
  start();
  touchWalk(db, 5 * MIN);
  expect(recoverWalk(db, 5 * MIN + 30_000)!.segments[0]!.endedAt).toBeNull();
});

test("a walk across midnight belongs to the day it started", () => {
  const walk = start(23 * HOUR + 50 * MIN);
  finishWalk(db, walk.id, 24 * HOUR + 20 * MIN);
  expect(cardioByDay(db, DAY)).toMatchObject([{ id: walk.id, minutes: 30, source: "gps" }]);
  expect(cardioByDay(db, "2026-12-30")).toEqual([]);
});

test("an open walk is not in the list of the day", () => {
  start();
  expect(cardioByDay(db, DAY)).toEqual([]);
});

test("a walk with only the timer has no distance, and lasts at least 1 min", () => {
  finishWalk(db, start().id, 5000);
  expect(row()).toMatchObject({ minutes: 1, distance_m: null });
});

test("pausing and resuming makes a new segment, without counting the pause", () => {
  const walk = start();
  addFixes(db, walk.segments[0]!.id, [fix(0, 0)], newId, 0);
  pauseWalk(db, walk.id, 10 * MIN, 10 * MIN);
  const segmentId = newId();
  resumeWalk(db, walk.id, segmentId, 20 * MIN);
  resumeWalk(db, walk.id, newId(), 20 * MIN);
  addFixes(db, segmentId, [fix(20 * MIN, 0.01)], newId, 20 * MIN);
  finishWalk(db, walk.id, 25 * MIN);
  expect(row()).toMatchObject({ minutes: 15, distance_m: 0, ended_at: 25 * MIN });
  expect(walkRoute(db, walk.id)).toEqual([[fix(0, 0)], [fix(20 * MIN, 0.01)]]);
});

test("late points do not enter a closed segment, nor old ones a new segment", () => {
  const walk = start(HOUR);
  addFixes(db, walk.segments[0]!.id, [fix(50 * MIN, 0.01)], newId, HOUR);
  pauseWalk(db, walk.id, HOUR + MIN, HOUR + MIN);
  addFixes(db, walk.segments[0]!.id, [fix(HOUR + 2 * MIN, 0)], newId, HOUR + 2 * MIN);
  expect(walkRoute(db, walk.id)).toEqual([[]]);
  expect(openWalk(db)!.segments[0]!.lastSeenAt).toBe(HOUR + MIN);
});

test("deleting a walk erases its route for good", () => {
  const walk = start();
  addFixes(db, walk.segments[0]!.id, [fix(0, 0)], newId, 0);
  finishWalk(db, walk.id, MIN);
  deleteWalk(db, walk.id, 2 * MIN);
  expect(db.all("SELECT 1 FROM walk_point", [])).toEqual([]);
  expect(db.all("SELECT 1 FROM walk_segment", [])).toEqual([]);
  expect(db.all("SELECT deleted_at FROM cardio_log", [])).toEqual([{ deleted_at: 2 * MIN }]);
});

test("correcting the minutes keeps the distance", () => {
  const walk = start();
  addFixes(db, walk.segments[0]!.id, [fix(0, 0), fix(2 * MIN, 0.001)], newId, 2 * MIN);
  finishWalk(db, walk.id, 3 * MIN);
  const [done] = cardioByDay(db, DAY);
  saveCardio(db, { ...done!, minutes: 40 }, 4 * MIN);
  expect(cardioByDay(db, DAY)).toEqual([{ ...done, minutes: 40 }]);
  expect(done!.distanceM).toBeCloseTo(111, 0);
});
