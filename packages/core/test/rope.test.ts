import { expect, test } from "vitest";
import { completedRounds, INITIAL_ROPE, pauseRope, resumeRope, ropeAt, ropeElapsed, recentLegPain } from "../src/index";

test("initial dose", () => expect(INITIAL_ROPE).toEqual({ rounds: 5, workSeconds: 20, restSeconds: 40 }));

test("phases, with no rest after the last round", () => {
  expect(ropeAt(INITIAL_ROPE, 0)).toEqual({ phase: "work", round: 1, remaining: 20 });
  expect(ropeAt(INITIAL_ROPE, 20)).toEqual({ phase: "rest", round: 1, remaining: 40 });
  expect(ropeAt(INITIAL_ROPE, 60)).toEqual({ phase: "work", round: 2, remaining: 20 });
  expect(ropeAt(INITIAL_ROPE, 260)).toEqual({ phase: "done", round: 5, remaining: 0 });
});

test("remaining rounds up inside a phase", () => {
  expect(ropeAt(INITIAL_ROPE, 19.2)).toEqual({ phase: "work", round: 1, remaining: 1 });
});

test("only finished rounds count", () => {
  expect(completedRounds(INITIAL_ROPE, 0)).toBe(0);
  expect(completedRounds(INITIAL_ROPE, 19)).toBe(0);
  expect(completedRounds(INITIAL_ROPE, 20)).toBe(1);
  expect(completedRounds(INITIAL_ROPE, 75)).toBe(1);
  expect(completedRounds(INITIAL_ROPE, 9999)).toBe(5);
});

test("leg pain pauses the rope for 7 days", () => {
  expect(recentLegPain(null, "2027-01-10")).toBe(false);
  expect(recentLegPain("2027-01-10", "2027-01-10")).toBe(true);
  expect(recentLegPain("2027-01-04", "2027-01-10")).toBe(true);
  expect(recentLegPain("2027-01-03", "2027-01-10")).toBe(false);
  expect(recentLegPain("2026-12-31", "2027-01-06")).toBe(true);
});

test("a pause stops the clock, so waiting on the stop menu adds no rounds", () => {
  const run = { startsAt: 0, pausedAt: null };
  const paused = pauseRope(run, 65_000);
  expect(ropeElapsed(paused, 145_000)).toBe(65);
  expect(completedRounds(INITIAL_ROPE, ropeElapsed(paused, 600_000))).toBe(1);
  expect(pauseRope(paused, 100_000)).toEqual(paused);
  const resumed = resumeRope(paused, 145_000);
  expect(ropeElapsed(resumed, 146_000)).toBe(66);
  expect(resumeRope(resumed, 200_000)).toEqual(resumed);
});
