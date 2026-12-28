import { expect, test } from "vitest";
import { dayPlan } from "../src/index";

test("weekly plan", () => {
  expect(dayPlan("2026-12-28")).toEqual({ strength: true, rope: false, walks: 2 }); // seg
  expect(dayPlan("2026-12-29")).toEqual({ strength: false, rope: true, walks: 2 }); // ter
  expect(dayPlan("2027-01-02")).toEqual({ strength: false, rope: true, walks: 2 }); // sáb
  expect(dayPlan("2027-01-03")).toEqual({ strength: false, rope: false, walks: 1 }); // dom
});
