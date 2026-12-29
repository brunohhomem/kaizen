/** Degrees, clockwise from the top. */
export type Arc = { from: number; to: number };

const GAP = 6;

const arc = (from: number, to: number): Arc | null => (to > from ? { from, to } : null);

/** The two pieces of the rest ring: the time left and the time already rested. */
export function ringArcs(remaining: number, total: number): { left: Arc | null; done: Arc | null } {
  const to = Math.min(360 - GAP, Math.max(0, (360 * remaining) / total));
  return { left: arc(GAP, to), done: to === 360 - GAP ? null : arc(to + GAP, 360) };
}

/** 90 becomes "1:30". */
export function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
