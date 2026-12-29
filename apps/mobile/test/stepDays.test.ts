import { expect, test } from "vitest";

import { toDailySteps } from "../src/steps/days";

test("fills the days without data with zero, up to today", () => {
  const groups = [
    { startTime: "2026-12-30T00:00", result: { COUNT_TOTAL: 5200 } },
    { startTime: "2027-01-01T00:00", result: { COUNT_TOTAL: 80 } },
  ];
  expect(toDailySteps(groups, "2027-01-01", 4)).toEqual([
    { day: "2026-12-29", steps: 0 },
    { day: "2026-12-30", steps: 5200 },
    { day: "2026-12-31", steps: 0 },
    { day: "2027-01-01", steps: 80 },
  ]);
});
