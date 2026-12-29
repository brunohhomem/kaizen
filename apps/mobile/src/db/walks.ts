import { type Fix, type Segment, walkDistance, walkSeconds } from "@kaizen/core";

import { type Db, transaction } from "./schema";

export type Walk = { id: string; day: string; startedAt: number; endedAt: number | null; segments: Segment[] };

/** A silence shorter than this is a quick restart of the app, not a pause. */
const RESTART_MS = 60_000;
/** Same rule as a forgotten workout. */
const FORGOTTEN_MS = 12 * 60 * 60_000;
/** The GPS clock and the phone clock are never exactly the same. */
const CLOCK_DRIFT_MS = 10_000;

export function startWalk(db: Db, i: { id: string; segmentId: string; day: string; now: number }): Walk {
  const open = openWalk(db);
  if (open) return open;
  transaction(db, () => {
    db.run(
      "INSERT INTO cardio_log (id, day, kind, source, started_at, updated_at) VALUES (?, ?, 'walk', 'gps', ?, ?)",
      [i.id, i.day, i.now, i.now],
    );
    insertSegment(db, i.id, i.segmentId, i.now);
  });
  return openWalk(db)!;
}

function insertSegment(db: Db, walkId: string, segmentId: string, now: number): void {
  db.run("INSERT INTO walk_segment (id, cardio_id, started_at, last_seen_at, updated_at) VALUES (?, ?, ?, ?, ?)", [
    segmentId, walkId, now, now, now,
  ]);
}

export function getWalk(db: Db, id: string): Walk | null {
  const [walk] = db.all<Omit<Walk, "segments">>(
    `SELECT id, day, started_at AS startedAt, ended_at AS endedAt FROM cardio_log
     WHERE id = ? AND started_at IS NOT NULL AND deleted_at IS NULL`,
    [id],
  );
  if (!walk) return null;
  const segments = db.all<Segment>(
    `SELECT id, started_at AS startedAt, last_seen_at AS lastSeenAt, ended_at AS endedAt
     FROM walk_segment WHERE cardio_id = ? ORDER BY started_at, id`,
    [id],
  );
  return { ...walk, segments };
}

export function openWalk(db: Db): Walk | null {
  const [row] = db.all<{ id: string }>(
    "SELECT id FROM cardio_log WHERE started_at IS NOT NULL AND ended_at IS NULL AND deleted_at IS NULL LIMIT 1",
    [],
  );
  return row ? getWalk(db, row.id) : null;
}

/** Points that arrive after the segment ended, or from before it started, are left out. */
export function addFixes(db: Db, segmentId: string, fixes: Fix[], newId: () => string, now: number): void {
  const [segment] = db.all<{ startedAt: number }>(
    "SELECT started_at AS startedAt FROM walk_segment WHERE id = ? AND ended_at IS NULL",
    [segmentId],
  );
  if (!segment) return;
  transaction(db, () => {
    for (const fix of fixes) {
      if (fix.at < segment.startedAt - CLOCK_DRIFT_MS) continue;
      db.run("INSERT INTO walk_point (id, segment_id, at, lat, lng, accuracy, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
        newId(), segmentId, fix.at, fix.lat, fix.lng, fix.accuracy, now,
      ]);
    }
    db.run("UPDATE walk_segment SET last_seen_at = ?, updated_at = ? WHERE id = ?", [now, now, segmentId]);
  });
}

/** Records that the app is alive, for the walks without GPS. */
export function touchWalk(db: Db, now: number): void {
  db.run("UPDATE walk_segment SET last_seen_at = ?, updated_at = ? WHERE ended_at IS NULL", [now, now]);
}

/** `at` is when the walking stopped, which can be earlier than `now`. */
export function pauseWalk(db: Db, id: string, at: number, now: number): void {
  db.run(
    "UPDATE walk_segment SET ended_at = ?, last_seen_at = ?, updated_at = ? WHERE cardio_id = ? AND ended_at IS NULL",
    [at, at, now, id],
  );
}

export function resumeWalk(db: Db, id: string, segmentId: string, now: number): void {
  const walk = getWalk(db, id);
  if (!walk || walk.endedAt !== null || walk.segments.some((s) => s.endedAt === null)) return;
  insertSegment(db, id, segmentId, now);
}

export function finishWalk(db: Db, id: string, now: number): void {
  const walk = getWalk(db, id);
  if (!walk || walk.endedAt !== null) return;
  const route = walkRoute(db, id);
  const minutes = Math.max(1, Math.round(walkSeconds(walk.segments, now) / 60));
  const endedAt = Math.max(...walk.segments.map((s) => s.endedAt ?? now));
  transaction(db, () => {
    pauseWalk(db, id, now, now);
    db.run("UPDATE cardio_log SET minutes = ?, distance_m = ?, ended_at = ?, updated_at = ? WHERE id = ?", [
      minutes, route.some((fixes) => fixes.length > 0) ? walkDistance(route) : null, endedAt, now, id,
    ]);
  });
}

const lastSeen = (walk: Walk) => Math.max(...walk.segments.map((s) => s.lastSeenAt));

/** A walk without activity for 12 h ends at its last record. */
export function closeForgottenWalk(db: Db, now: number): void {
  const walk = openWalk(db);
  if (!walk || now - lastSeen(walk) < FORGOTTEN_MS) return;
  pauseWalk(db, walk.id, lastSeen(walk), now);
  finishWalk(db, walk.id, now);
}

/** The open walk after the app restarts: the time with the app dead counts as a pause. Call it once per process. */
export function recoverWalk(db: Db, now: number): Walk | null {
  closeForgottenWalk(db, now);
  const walk = openWalk(db);
  if (walk && now - lastSeen(walk) >= RESTART_MS) pauseWalk(db, walk.id, lastSeen(walk), now);
  return openWalk(db);
}

/** The points of each segment, in order. */
export function walkRoute(db: Db, id: string): Fix[][] {
  return (getWalk(db, id)?.segments ?? []).map((s) =>
    db.all<Fix>("SELECT at, lat, lng, accuracy FROM walk_point WHERE segment_id = ? ORDER BY at", [s.id]),
  );
}

/** The route shows where the user lives, so it is erased for good instead of only marked. */
export function deleteWalk(db: Db, id: string, now: number): void {
  transaction(db, () => {
    db.run("DELETE FROM walk_point WHERE segment_id IN (SELECT id FROM walk_segment WHERE cardio_id = ?)", [id]);
    db.run("DELETE FROM walk_segment WHERE cardio_id = ?", [id]);
    db.run("UPDATE cardio_log SET deleted_at = ?, updated_at = ? WHERE id = ?", [now, now, id]);
  });
}
