import { expect, test } from "vitest";
import { cleanRoute, type Fix, formatDistance, formatPace, walkDistance, walkSeconds } from "../src/index";

/** Near latitude 0, a thousandth of a degree is about 111 m. */
const fix = (s: number, lat: number, accuracy = 10): Fix => ({ at: s * 1000, lat, lng: 0, accuracy });

test("adds up a straight walk", () => {
  expect(walkDistance([[fix(0, 0), fix(80, 0.001), fix(160, 0.002)]])).toBeCloseTo(222, 0);
});

test("standing still, bad accuracy and jumps add nothing", () => {
  expect(walkDistance([[fix(0, 0), fix(5, 0.00002), fix(10, 0), fix(15, 0.00003)]])).toBe(0);
  expect(walkDistance([[fix(0, 0), fix(80, 0.001, 80)]])).toBe(0);
  expect(walkDistance([[fix(0, 0), fix(5, 0.003)]])).toBe(0);
});

test("one bad point after a long stop adds nothing, during the walk and at its end", () => {
  const still = Array.from({ length: 121 }, (_, i) => fix(i * 5, 0));
  const jump = fix(605, 0.0027);
  const back = Array.from({ length: 60 }, (_, i) => fix(610 + i * 5, 0));
  expect(walkDistance([[...still, jump]])).toBe(0);
  expect(walkDistance([[...still, jump, ...back]])).toBe(0);
  // With few points while still, as the phone sends them.
  expect(walkDistance([[fix(0, 0), fix(600, 0.0027), fix(605, 0.00001), fix(900, 0)]])).toBe(0);
});

test("walking on after a long stop still counts", () => {
  const still = Array.from({ length: 121 }, (_, i) => fix(i * 5, 0));
  const walking = Array.from({ length: 21 }, (_, i) => fix(605 + i * 5, i * 0.00005));
  expect(walkDistance([[...still, ...walking]])).toBeGreaterThan(95);
});

test("drift smaller than the accuracy of the signal adds nothing", () => {
  expect(walkDistance([[fix(0, 0, 25), fix(10, 0.00014, 25), fix(20, 0, 25), fix(30, 0.00014, 25)]])).toBe(0);
});

test("slow steps add up, because the reference stays until the movement is real", () => {
  expect(walkDistance([Array.from({ length: 41 }, (_, i) => fix(i * 4, i * 0.00005))])).toBeGreaterThan(200);
});

test("a pause is a gap in distance and time", () => {
  expect(walkDistance([[fix(0, 0)], [fix(600, 0.01)]])).toBe(0);
  const seg = (id: string, startedAt: number, endedAt: number | null) => ({ id, startedAt, lastSeenAt: startedAt, endedAt });
  expect(walkSeconds([seg("a", 0, 60_000), seg("b", 120_000, null)], 150_000)).toBe(90);
});

test("the drawn route has only the points that count", () => {
  const good = [fix(0, 0), fix(80, 0.001)];
  expect(cleanRoute([[good[0]!, fix(5, 0.003), fix(40, 0.0005, 80), good[1]!], []])).toEqual([good, []]);
});

test("formats", () => {
  expect(formatDistance(349.6)).toBe("350 m");
  expect(formatDistance(999.7)).toBe("1,0 km");
  expect(formatDistance(2440)).toBe("2,4 km");
  expect(formatPace(2000, 1500)).toBe("12:30 /km");
  expect(formatPace(1000, 599.8)).toBe("10:00 /km");
  expect(formatPace(20, 60)).toBeNull();
});
