import { currentStep, finish, logSet, type Session, startSession, uuidv7 } from "@kaizen/core";
import { beforeEach, expect, test } from "vitest";

import { lastFinishedWorkout, listMeasurements, saveMeasurement, saveSession } from "../src/db/repositories";
import { getGoals, saveDailySteps, saveGoals, stepsOn, trainedDays } from "../src/db/routine";
import { type Db, migrate, MIGRATIONS } from "../src/db/schema";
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

const start = (day: string) => startSession({ id: newId(), workout: "A", day, now: 0 });
const withSet = (s: Session) =>
  logSet(s, { id: newId(), ...currentStep(s)!, amount: 10, loadKg: null, effort: "2-3", loggedAt: 1 });

test("goals have defaults, are saved once per key and stay in range", () => {
  expect(getGoals(db)).toEqual({ workoutsPerWeek: 4, stepsPerDay: 8000 });
  saveGoals(db, { workoutsPerWeek: 9, stepsPerDay: 500 }, newId, 1);
  expect(getGoals(db)).toEqual({ workoutsPerWeek: 7, stepsPerDay: 1000 });
  saveGoals(db, { workoutsPerWeek: 0, stepsPerDay: 99000 }, newId, 2);
  expect(getGoals(db)).toEqual({ workoutsPerWeek: 1, stepsPerDay: 30000 });
  expect(db.all("SELECT 1 FROM setting", [])).toHaveLength(2);
});

test("a new reading replaces the steps of the day", () => {
  expect(stepsOn(db, "2026-12-29")).toBeNull();
  saveDailySteps(db, [{ day: "2026-12-29", steps: 100 }], newId, 1);
  saveDailySteps(db, [{ day: "2026-12-29", steps: 250 }], newId, 2);
  expect(stepsOn(db, "2026-12-29")).toBe(250);
});

test("lists each trained day once, within the range, and only with sets done", () => {
  for (const day of ["2026-12-30", "2026-12-28", "2026-12-28", "2026-12-27"]) {
    saveSession(db, finish(withSet(start(day)), 5, "time"), 5);
  }
  saveSession(db, finish(start("2026-12-29"), 5, "tired"), 5);
  saveSession(db, withSet(start("2026-12-31")), 5);
  expect(trainedDays(db, "2026-12-28", "2027-01-03")).toEqual(["2026-12-28", "2026-12-30"]);
});

test("a database from version 1 keeps its workouts and measurements", () => {
  const old = memoryDb();
  old.exec(MIGRATIONS[0]!);
  old.exec("PRAGMA user_version = 1");
  saveSession(old, finish(withSet(start("2026-12-28")), 5, "time"), 5);
  old.run(
    "INSERT INTO measurement (id, day, weight_kg, waist_cm, arm_cm, updated_at) VALUES (?, '2026-12-28', 80, 90, 30, 1)",
    [newId()],
  );

  migrate(old);

  expect(lastFinishedWorkout(old)).toBe("A");
  expect(listMeasurements(old)).toMatchObject([{ day: "2026-12-28", weightKg: 80, waistCm: 90, armRightCm: null }]);
  expect(old.all("SELECT arm_cm FROM measurement", [])).toEqual([{ arm_cm: 30 }]);
});

test("a measurement keeps both sides apart", () => {
  const m = {
    id: newId(), day: "2027-01-10", weightKg: 80, waistCm: 90, hipCm: null, chestCm: null,
    armRightCm: 31, armLeftCm: 30, forearmRightCm: 26, forearmLeftCm: 25, thighRightCm: 55, thighLeftCm: 54,
  };
  saveMeasurement(db, m, 1);
  expect(listMeasurements(db)).toEqual([m]);
  saveMeasurement(db, { ...m, thighLeftCm: 53 }, 2);
  expect(listMeasurements(db)).toEqual([{ ...m, thighLeftCm: 53 }]);
});
