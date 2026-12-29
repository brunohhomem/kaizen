import { expect, test } from "vitest";

import { chartPoints } from "../src/measurements/chart";

const p = (day: string, value: number) => ({ day, value });

test("x follows the calendar and higher values sit higher", () => {
  const pts = chartPoints([p("2027-01-03", 80), p("2027-01-10", 79), p("2027-01-31", 78)], 280, 100);
  expect(pts.map((q) => q.x)).toEqual([0, 70, 280]);
  expect(pts[0]!.y).toBeLessThan(pts[2]!.y);
});

test("small changes do not look huge: the scale spans at least 4", () => {
  const pts = chartPoints([p("2027-01-03", 80), p("2027-01-10", 79.6)], 280, 100);
  expect(Math.abs(pts[0]!.y - pts[1]!.y)).toBeCloseTo(10, 5);
});

test("one point does not divide by zero", () => {
  expect(chartPoints([p("2027-01-03", 80)], 280, 100)).toEqual([{ x: 140, y: 50, day: "2027-01-03" }]);
});
