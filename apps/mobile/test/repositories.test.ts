import { currentStep, finish, logSet, type Session, type SetEntry, skipExercise, startSession, uuidv7 } from "@kaizen/core";
import { beforeEach, expect, test } from "vitest";

import {
  cardioByDay,
  deleteCardio,
  discardSession,
  findOpenSession,
  lastFinishedWorkout,
  lastPainDay,
  lastSetFor,
  listMeasurements,
  saveCardio,
  saveMeasurement,
  savePain,
  saveSession,
} from "../src/db/repositories";
import { type Db, migrate } from "../src/db/schema";
import { memoryDb } from "./memoryDb";

let db: Db;
let counter = 0;
const newId = () => {
  counter += 1;
  return uuidv7(counter, new Uint8Array(10).fill(counter));
};

beforeEach(() => {
  counter = 0;
  db = memoryDb();
  migrate(db);
});

const open = (workout: "A" | "B" = "A", now = 0) =>
  startSession({ id: newId(), workout, day: "2026-12-28", now });

const withSet = (s: Session, overrides: Partial<SetEntry> = {}) =>
  logSet(s, { id: newId(), ...currentStep(s)!, amount: 10, loadKg: null, effort: "2-3", loggedAt: 1, ...overrides });

const count = (table: string) => db.all<{ n: number }>(`SELECT count(*) AS n FROM ${table}`, [])[0]!.n;

test("resumes an open session", () => {
  let s = withSet(withSet(open()));
  s = withSet(skipExercise(s, 1), { loadKg: 7.5, effort: "4+" });
  saveSession(db, s, 10);

  expect(findOpenSession(db)).toEqual(s);
  expect(currentStep(findOpenSession(db)!)).toEqual({ exerciseIndex: 2, setIndex: 1 });
});

test("saving twice does not duplicate", () => {
  const s = withSet(withSet(withSet(open())));
  saveSession(db, s, 10);
  saveSession(db, s, 20);

  expect(count("workout")).toBe(1);
  expect(count("workout_exercise")).toBe(6);
  expect(count("set_log")).toBe(3);
});

test("only changed rows get a new updated_at, so sync will not resend everything", () => {
  const s = withSet(open());
  saveSession(db, s, 10);
  saveSession(db, withSet(s), 20);

  expect(db.all("SELECT updated_at FROM set_log ORDER BY set_index", [])).toEqual([
    { updated_at: 10 },
    { updated_at: 20 },
  ]);
  expect(db.all("SELECT updated_at FROM workout", [])).toEqual([{ updated_at: 10 }]);
});

test("a failed save leaves nothing half written", () => {
  const s = withSet(open());
  const broken = { ...s, sets: [{ ...s.sets[0]!, amount: null as unknown as number }] };
  expect(() => saveSession(db, broken, 10)).toThrow();
  expect(count("workout")).toBe(0);
});

test("finished session is not open", () => {
  saveSession(db, finish(withSet(open()), 50), 50);
  expect(findOpenSession(db)).toBeNull();
  expect(lastFinishedWorkout(db)).toBe("A");
});

test("empty session does not move the queue", () => {
  saveSession(db, finish(open(), 50, "time"), 50);
  expect(lastFinishedWorkout(db)).toBeNull();

  saveSession(db, finish(withSet(open("B", 60)), 70, "time"), 70);
  expect(lastFinishedWorkout(db)).toBe("B");
});

test("prefills from last set", () => {
  expect(lastSetFor(db, "goblet-squat")).toBeNull();
  let s = withSet(open(), { amount: 8, loadKg: 6, loggedAt: 1 });
  s = withSet(s, { amount: 12, loadKg: 7.5, loggedAt: 2 });
  saveSession(db, s, 10);
  expect(lastSetFor(db, "goblet-squat")).toEqual({ amount: 12, loadKg: 7.5 });
});

test("migrate is repeatable", () => {
  saveSession(db, withSet(open()), 10);
  migrate(db);
  expect(count("set_log")).toBe(1);
});

test("deleted rows are hidden", () => {
  const walk = { id: newId(), day: "2026-12-28", kind: "walk", minutes: 30, rounds: null, distanceM: null, source: "manual" } as const;
  saveCardio(db, walk, 10);
  saveCardio(db, { ...walk, minutes: 45 }, 11);
  expect(cardioByDay(db, "2026-12-28")).toEqual([{ ...walk, minutes: 45 }]);
  expect(cardioByDay(db, "2026-12-29")).toEqual([]);
  deleteCardio(db, walk.id, 12);
  expect(cardioByDay(db, "2026-12-28")).toEqual([]);

  const s = withSet(open());
  saveSession(db, s, 10);
  discardSession(db, s.id, 20);
  expect(findOpenSession(db)).toBeNull();
  expect(lastSetFor(db, "goblet-squat")).toBeNull();

  expect(count("cardio_log")).toBe(1);
  expect(count("workout")).toBe(1);
});

test("last pain day by region", () => {
  const pain = (region: "knee" | "shoulder" | "shin", level: number, day: string) =>
    savePain(db, { id: newId(), region, level, exerciseSlug: null, day }, 1);
  pain("knee", 3, "2026-12-10");
  pain("shoulder", 5, "2026-12-12");
  pain("shin", 0, "2026-12-13");

  expect(lastPainDay(db, ["knee"])).toBe("2026-12-10");
  expect(lastPainDay(db, ["knee", "shoulder"])).toBe("2026-12-12");
  expect(lastPainDay(db, ["shin"])).toBeNull();
  expect(lastPainDay(db, [])).toBeNull();
});

test("measurements come back in day order and can be edited", () => {
  const m = { id: newId(), day: "2027-01-10", weightKg: 80, waistCm: 90, hipCm: null, chestCm: null, armRightCm: 30.5, armLeftCm: null, forearmRightCm: null, forearmLeftCm: null, thighRightCm: null, thighLeftCm: null };
  saveMeasurement(db, m, 1);
  const earlier = { ...m, id: newId(), day: "2027-01-03" };
  saveMeasurement(db, earlier, 2);
  saveMeasurement(db, { ...m, weightKg: 79.5 }, 3);
  expect(listMeasurements(db)).toEqual([earlier, { ...m, weightKg: 79.5 }]);
});
