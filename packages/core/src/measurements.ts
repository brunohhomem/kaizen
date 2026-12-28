import { daysBetween } from "./schedule";

export type Point = { day: string; value: number };

const WINDOW_DAYS = 28;
const MIN_POINTS = 3;
/** A shorter span, stretched to 28 days, would turn daily variation into a scary number. */
const MIN_SPAN_DAYS = 14;

/** Reads a non-negative number typed with comma or dot. Anything else is null. */
export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null;
}

/** Points from the 28 days that end at the most recent one. */
function recent(points: Point[]): Point[] {
  const latest = points.reduce((max, p) => (p.day > max ? p.day : max), "");
  return points.filter((p) => daysBetween(p.day, latest) <= WINDOW_DAYS);
}

export function pointsUntilTrend(points: Point[]): number {
  return Math.max(0, MIN_POINTS - recent(points).length);
}

/** Change over 28 days along the least-squares line, or null with too few points or days. */
export function trend(points: Point[]): number | null {
  const used = recent(points);
  if (used.length < MIN_POINTS) return null;

  const xs = used.map((p) => daysBetween(used[0]!.day, p.day));
  if (Math.max(...xs) - Math.min(...xs) < MIN_SPAN_DAYS) return null;
  const meanX = xs.reduce((a, b) => a + b, 0) / used.length;
  const meanY = used.reduce((sum, p) => sum + p.value, 0) / used.length;
  let covariance = 0;
  let variance = 0;
  used.forEach((p, i) => {
    covariance += (xs[i]! - meanX) * (p.value - meanY);
    variance += (xs[i]! - meanX) ** 2;
  });
  return (covariance / variance) * WINDOW_DAYS;
}
