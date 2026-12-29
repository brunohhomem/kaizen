import { beforeEach, expect, test } from "vitest";

import { pastDays } from "../src/db/history";
import { saveCardio } from "../src/db/repositories";
import { saveDailySteps } from "../src/db/routine";
import { type Db, migrate } from "../src/db/schema";
import { finishWalk, startWalk } from "../src/db/walks";
import { memoryDb } from "./memoryDb";

let db: Db;
let counter = 0;
const newId = () => `id-${(counter += 1)}`;

beforeEach(() => {
  counter = 0;
  db = memoryDb();
  migrate(db);
});

test("past days, newest first, with their walks and steps, without today", () => {
  saveDailySteps(
    db,
    [{ day: "2026-12-01", steps: 7000 }, { day: "2026-12-28", steps: 5200 }, { day: "2026-12-29", steps: 100 }],
    newId,
    1,
  );
  const manual = { id: "manual", day: "2026-12-28", kind: "walk", minutes: 30, rounds: null, distanceM: null, source: "manual" } as const;
  saveCardio(db, manual, 1);
  saveCardio(db, { ...manual, id: "rope", day: "2026-12-26", kind: "rope" }, 1);
  startWalk(db, { id: "gps", segmentId: "s", day: "2026-12-27", now: 0 });
  finishWalk(db, "gps", 20 * 60_000);

  expect(pastDays(db, "2026-12-29")).toEqual([
    { day: "2026-12-28", steps: 5200, walks: [manual] },
    { day: "2026-12-27", steps: null, walks: [{ ...manual, id: "gps", day: "2026-12-27", minutes: 20, source: "gps" }] },
    { day: "2026-12-01", steps: 7000, walks: [] },
  ]);
});

test("a walk still open is not in the past days", () => {
  startWalk(db, { id: "gps", segmentId: "s", day: "2026-12-28", now: 0 });
  expect(pastDays(db, "2026-12-29")).toEqual([]);
});
