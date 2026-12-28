import { expect, test } from "vitest";
import { parseDecimal, pointsUntilTrend, trend } from "../src/index";

test("accepts comma and rejects junk", () => {
  expect(parseDecimal("80,5")).toBe(80.5);
  expect(parseDecimal(" 80 ")).toBe(80);
  for (const bad of ["", "abc", "8,0,5", "-80"]) expect(parseDecimal(bad)).toBeNull();
});

const points = (...pairs: [string, number][]) => pairs.map(([day, value]) => ({ day, value }));
const p = points(["2027-01-03", 80], ["2027-01-10", 79.5], ["2027-01-17", 79], ["2027-01-24", 78.5]);

test("4-week trend", () => {
  expect(trend(p)).toBeCloseTo(-2, 5);
  expect(trend(p.slice(0, 2))).toBeNull();
});

test("trend ignores points older than 28 days and does not depend on order", () => {
  const old = points(["2026-12-01", 200]);
  expect(trend([...p, ...old].reverse())).toBeCloseTo(-2, 5);
});

test("counts how many measurements are missing for a trend", () => {
  expect(pointsUntilTrend([])).toBe(3);
  expect(pointsUntilTrend(p.slice(0, 2))).toBe(1);
  expect(pointsUntilTrend(p)).toBe(0);
  expect(pointsUntilTrend(points(["2026-11-01", 80], ["2026-11-08", 80], ["2027-01-10", 80]))).toBe(2);
});

test("no trend from a few days, which would exaggerate the change", () => {
  expect(trend(points(["2027-01-01", 80], ["2027-01-02", 80.5], ["2027-01-03", 81]))).toBeNull();
  expect(trend(points(["2027-01-01", 80], ["2027-01-08", 80], ["2027-01-15", 80]))).toBe(0);
});
