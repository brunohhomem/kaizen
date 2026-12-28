import { currentStep, logSet, startSession } from "@kaizen/core";
import { expect, test } from "vitest";

import { exportData } from "../src/db/export";
import { deleteCardio, saveCardio, saveMeasurement, savePain, saveSession } from "../src/db/repositories";
import { migrate } from "../src/db/schema";
import { memoryDb } from "./memoryDb";

const id = (n: number) => `00000000-0001-7000-8000-0000000000${n}0`;

test("exports every row of every table, including deleted ones", () => {
  const db = memoryDb();
  migrate(db);
  const s = startSession({ id: id(1), workout: "A", day: "2026-12-28", now: 0 });
  const entry = { id: id(2), ...currentStep(s)!, amount: 10, loadKg: 7.5, effort: "2-3" as const, loggedAt: 1 };
  saveSession(db, logSet(s, entry), 1);
  saveCardio(db, { id: id(3), day: "2026-12-28", kind: "walk", minutes: 30, rounds: null, source: "manual" }, 1);
  deleteCardio(db, id(3), 2);
  saveMeasurement(db, { id: id(4), day: "2026-12-28", weightKg: 80, waistCm: 90, hipCm: null, chestCm: null, armCm: null, thighCm: null }, 1);
  savePain(db, { id: id(5), region: "knee", level: 2, exerciseSlug: null, day: "2026-12-28" }, 1);

  const data = exportData(db, 99);

  expect(data.version).toBe(1);
  expect(data.exportedAt).toBe(99);
  expect(Object.fromEntries(Object.entries(data.tables).map(([name, rows]) => [name, rows.length]))).toEqual({
    workout: 1,
    workout_exercise: 6,
    set_log: 1,
    pain_log: 1,
    cardio_log: 1,
    measurement: 1,
  });
  expect(data.tables.set_log![0]).toMatchObject({ id: id(2), amount: 10, load_kg: 7.5 });
  expect(JSON.parse(JSON.stringify(data))).toEqual(data);
});
