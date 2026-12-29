import { daysBetween } from "./schedule";
import type { PainRegion } from "./session";

export type RopeConfig = { rounds: number; workSeconds: number; restSeconds: number };
export type RopeMoment = { phase: "work" | "rest" | "done"; round: number; remaining: number };

export const INITIAL_ROPE: RopeConfig = { rounds: 5, workSeconds: 20, restSeconds: 40 };

/** Jumping loads these the most, so recent pain in any of them shows a warning. */
export const LEG_REGIONS = ["foot", "ankle", "shin", "calf", "knee"] as const satisfies readonly PainRegion[];

const RECENT_DAYS = 7;

export function ropeAt(c: RopeConfig, elapsedSeconds: number): RopeMoment {
  const cycle = c.workSeconds + c.restSeconds;
  const total = c.rounds * cycle - c.restSeconds;
  if (elapsedSeconds >= total) return { phase: "done", round: c.rounds, remaining: 0 };

  const round = Math.floor(elapsedSeconds / cycle) + 1;
  const inCycle = elapsedSeconds % cycle;
  return inCycle < c.workSeconds
    ? { phase: "work", round, remaining: Math.ceil(c.workSeconds - inCycle) }
    : { phase: "rest", round, remaining: Math.ceil(cycle - inCycle) };
}

export function completedRounds(c: RopeConfig, elapsedSeconds: number): number {
  const { phase, round } = ropeAt(c, elapsedSeconds);
  return phase === "work" ? round - 1 : round;
}

/** A rope session on the clock. Times are ms; `startsAt` moves forward when a pause ends. */
export type RopeRun = { startsAt: number; pausedAt: number | null };

export function ropeElapsed(run: RopeRun, now: number): number {
  return ((run.pausedAt ?? now) - run.startsAt) / 1000;
}

export function pauseRope(run: RopeRun, now: number): RopeRun {
  return run.pausedAt === null ? { ...run, pausedAt: now } : run;
}

export function resumeRope(run: RopeRun, now: number): RopeRun {
  return run.pausedAt === null ? run : { startsAt: run.startsAt + now - run.pausedAt, pausedAt: null };
}

export function recentLegPain(lastLegPainDay: string | null, today: string): boolean {
  return lastLegPainDay !== null && daysBetween(lastLegPainDay, today) < RECENT_DAYS;
}
