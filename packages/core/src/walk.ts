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

/** The fixes of one segment without bad signal, jumps and drift. */
function cleanSegment(fixes: readonly Fix[]): Fix[] {
  const kept: Fix[] = [];
  for (const fix of fixes) {
    const accuracy = fix.accuracy ?? 0;
    if (accuracy > MAX_ACCURACY_M) continue;
    const last = kept.at(-1);
    if (last) {
      const moved = metersBetween(last, fix);
      // Within the error of the signal: keep the reference, so slow steps still add up.
      if (moved < Math.max(MIN_MOVE_M, accuracy)) continue;
      if (moved > (MAX_SPEED_MPS * (fix.at - last.at)) / 1000) continue;
    }
    kept.push(fix);
  }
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
