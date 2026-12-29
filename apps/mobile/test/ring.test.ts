import { expect, test } from "vitest";

import { formatClock, ringArcs } from "../src/rest/ring";

test("clock", () => {
  expect(formatClock(22)).toBe("0:22");
  expect(formatClock(90)).toBe("1:30");
});

test("left shrinks and done grows, with a 6 degree gap on each side", () => {
  expect(ringArcs(45, 90)).toEqual({ left: { from: 6, to: 180 }, done: { from: 186, to: 360 } });
});

test("never draws an inverted arc", () => {
  expect(ringArcs(0, 90)).toEqual({ left: null, done: { from: 6, to: 360 } });
  expect(ringArcs(1, 90).left).toBeNull();
  expect(ringArcs(105, 90)).toEqual({ left: { from: 6, to: 354 }, done: null });
});
