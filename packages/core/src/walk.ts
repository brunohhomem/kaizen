/** One GPS reading. `accuracy` is the radius of error in meters. */
export type Fix = { at: number; lat: number; lng: number; accuracy: number | null };
/** A stretch without pauses. `lastSeenAt` is the last sign that the app was alive. */
export type Segment = { id: string; startedAt: number; lastSeenAt: number; endedAt: number | null };

const MAX_ACCURACY_M = 30;
const MIN_MOVE_M = 8;
/** Faster than any walk, so it is a jump of the signal. */
const MAX_SPEED_MPS = 4;
const MIN_PACE_DISTANCE_M = 50;
const EARTH_RADIUS_M = 6_371_000;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function metersBetween(a: Fix, b: Fix): number {
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

const isWalkable = (from: Fix, to: Fix) => metersBetween(from, to) <= (MAX_SPEED_MPS * (to.at - from.at)) / 1000;

/** Within the error of the signal it is not a movement. */
const hasMoved = (from: Fix, to: Fix) => metersBetween(from, to) >= Math.max(MIN_MOVE_M, to.accuracy ?? 0);

/**
 * The fixes of one segment without bad signal, jumps and drift.
 * After a long stop the time alone would allow a big jump, so each point waits for the next one to
 * confirm it: a jump comes right back to where the user was.
 */
function cleanSegment(fixes: readonly Fix[]): Fix[] {
  const kept: Fix[] = [];
  let waiting: { fix: Fix; before: Fix } | null = null;
  let before: Fix | null = null;
  for (const fix of fixes) {
    if ((fix.accuracy ?? 0) > MAX_ACCURACY_M) continue;
    if (waiting && hasMoved(kept.at(-1)!, fix) && isWalkable(waiting.fix, fix)) kept.push(waiting.fix);
    waiting = null;
    const last = kept.at(-1);
    if (!last) kept.push(fix);
    // Without movement the reference stays, so slow steps still add up.
    else if (hasMoved(last, fix) && isWalkable(last, fix)) waiting = { fix, before: before! };
    before = fix;
  }
  // Nothing comes after the last point, so it is compared with the one right before it.
  if (waiting && isWalkable(waiting.before, waiting.fix)) kept.push(waiting.fix);
  return kept;
}

/** The route to draw: only the points that count for the distance. */
export function cleanRoute(segments: readonly (readonly Fix[])[]): Fix[][] {
  return segments.map(cleanSegment);
}

/** Meters walked. Never joins two segments, because a pause is a gap. */
export function walkDistance(segments: readonly (readonly Fix[])[]): number {
  let total = 0;
  for (const fixes of cleanRoute(segments)) {
    for (let i = 1; i < fixes.length; i++) total += metersBetween(fixes[i - 1]!, fixes[i]!);
  }
  return total;
}

/** Seconds walked. An open segment counts up to `now`. */
export function walkSeconds(segments: readonly Segment[], now: number): number {
  return segments.reduce((sum, s) => sum + Math.max(0, (s.endedAt ?? now) - s.startedAt), 0) / 1000;
}

export function formatDistance(meters: number): string {
  const rounded = Math.round(meters);
  return rounded < 1000 ? `${rounded} m` : `${(rounded / 1000).toFixed(1).replace(".", ",")} km`;
}

/** Minutes and seconds per km, or null when it is too soon to tell. */
export function formatPace(meters: number, seconds: number): string | null {
  if (meters < MIN_PACE_DISTANCE_M) return null;
  const perKm = Math.round((seconds / meters) * 1000);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")} /km`;
}
