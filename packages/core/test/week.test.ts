import { expect, test } from "vitest";
import { suggestRest, weekDays } from "../src/index";

test("the week runs from Monday to Sunday, across the year", () => {
  const week = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
  expect(weekDays("2026-12-28")).toEqual(week);
  expect(weekDays("2027-01-03")).toEqual(week);
});

test("suggests rest only after two days in a row, and not after training today", () => {
  expect(suggestRest(["2026-12-28", "2026-12-29"], "2026-12-30")).toBe(true);
  expect(suggestRest(["2026-12-29"], "2026-12-30")).toBe(false);
  expect(suggestRest(["2026-12-27", "2026-12-28"], "2026-12-30")).toBe(false);
  expect(suggestRest(["2026-12-28", "2026-12-29", "2026-12-30"], "2026-12-30")).toBe(false);
});
