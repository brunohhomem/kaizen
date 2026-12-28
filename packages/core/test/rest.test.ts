import { expect, test } from "vitest";
import { adjustRest, remainingSeconds } from "../src/index";

test("rounds up and never goes negative", () => {
  expect(remainingSeconds(90_000, 0)).toBe(90);
  expect(remainingSeconds(90_000, 89_100)).toBe(1);
  expect(remainingSeconds(90_000, 95_000)).toBe(0);
});

test("adjust never ends before now", () => {
  expect(adjustRest(60_000, 15, 0)).toBe(75_000);
  expect(adjustRest(10_000, -15, 0)).toBe(0);
});
