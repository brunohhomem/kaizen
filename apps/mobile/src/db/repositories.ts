import {
  type Effort,
  type PainRegion,
  type Session,
  type StopReason,
  type WorkoutKey,
  WORKOUTS,
} from "@kaizen/core";

import { type Db, transaction } from "./schema";

export type Cardio = {
  id: string;
  day: string;
  kind: "walk" | "rope" | "bag";
  minutes: number | null;
  rounds: number | null;
  source: "manual";
};

export type Measurement = {
  id: string;
  day: string;
  weightKg: number;
  waistCm: number;
  hipCm: number | null;
  chestCm: number | null;
  armCm: number | null;
  thighCm: number | null;
};

/**
 * Id of the exercise at `position` in a workout: the workout id with its last byte changed.
 * It is the same on every save, so saving again updates the row instead of adding one.
 */
function exerciseId(workoutId: string, position: number): string {
  const lastByte = Number.parseInt(workoutId.slice(-2), 16) ^ (position + 1);
  return workoutId.slice(0, -2) + lastByte.toString(16).padStart(2, "0");
}

/** Once finished, a workout stays finished: a stale screen cannot open it again. */
export function saveSession(db: Db, s: Session, now: number): void {
  transaction(db, () => {
    db.run(
      `INSERT INTO workout (id, key, day, started_at, finished_at, stop_reason, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         finished_at = excluded.finished_at, stop_reason = excluded.stop_reason, updated_at = excluded.updated_at
       WHERE finished_at IS NULL AND excluded.finished_at IS NOT NULL`,
      [s.id, s.workout, s.day, s.startedAt, s.finishedAt, s.stopReason, now],
    );
    for (const [position, e] of WORKOUTS[s.workout].entries()) {
      db.run(
        `INSERT INTO workout_exercise
           (id, workout_id, position, slug, sets, target_kind, target_min, target_max, rest_seconds, skipped, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET skipped = excluded.skipped, updated_at = excluded.updated_at
         WHERE skipped <> excluded.skipped`,
        [
          exerciseId(s.id, position), s.id, position, e.slug, e.sets,
          e.target.kind, e.target.min, e.target.max, e.restSeconds,
          s.skipped.includes(position) ? 1 : 0, now,
        ],
      );
    }
    for (const set of s.sets) {
      db.run(
        `INSERT INTO set_log (id, workout_exercise_id, set_index, amount, load_kg, effort, logged_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT DO NOTHING`,
        [set.id, exerciseId(s.id, set.exerciseIndex), set.setIndex, set.amount, set.loadKg, set.effort, set.loggedAt, now],
      );
    }
  });
}

export function findOpenSession(db: Db): Session | null {
  const [w] = db.all<{ id: string; workout: WorkoutKey; day: string; startedAt: number; stopReason: StopReason | null }>(
    `SELECT id, key AS workout, day, started_at AS startedAt, stop_reason AS stopReason
     FROM workout WHERE finished_at IS NULL AND deleted_at IS NULL
     ORDER BY started_at DESC LIMIT 1`,
    [],
  );
  if (!w) return null;

  const sets = db.all<{
    id: string; exerciseIndex: number; setIndex: number; amount: number;
    loadKg: number | null; effort: Effort; loggedAt: number;
  }>(
    `SELECT s.id, e.position AS exerciseIndex, s.set_index AS setIndex, s.amount,
            s.load_kg AS loadKg, s.effort, s.logged_at AS loggedAt
     FROM set_log s JOIN workout_exercise e ON e.id = s.workout_exercise_id
     WHERE e.workout_id = ? AND s.deleted_at IS NULL
     ORDER BY e.position, s.set_index`,
    [w.id],
  );
  const skipped = db.all<{ position: number }>(
    "SELECT position FROM workout_exercise WHERE workout_id = ? AND skipped = 1 ORDER BY position",
    [w.id],
  );
  return { ...w, sets, skipped: skipped.map((e) => e.position), finishedAt: null };
}

/** A workout that ended without any set does not count, so the queue stays where it was. */
export function lastFinishedWorkout(db: Db): WorkoutKey | null {
  const [row] = db.all<{ key: WorkoutKey }>(
    `SELECT key FROM workout w
     WHERE finished_at IS NOT NULL AND deleted_at IS NULL AND EXISTS (
       SELECT 1 FROM set_log s JOIN workout_exercise e ON e.id = s.workout_exercise_id
       WHERE e.workout_id = w.id AND s.deleted_at IS NULL)
     ORDER BY finished_at DESC LIMIT 1`,
    [],
  );
  return row?.key ?? null;
}

export function finishedWorkoutOn(db: Db, day: string): boolean {
  const rows = db.all(
    `SELECT 1 FROM workout w
     WHERE day = ? AND finished_at IS NOT NULL AND deleted_at IS NULL AND EXISTS (
       SELECT 1 FROM set_log s JOIN workout_exercise e ON e.id = s.workout_exercise_id
       WHERE e.workout_id = w.id AND s.deleted_at IS NULL)
     LIMIT 1`,
    [day],
  );
  return rows.length > 0;
}

export function lastSetFor(db: Db, slug: string): { amount: number; loadKg: number | null } | null {
  const [row] = db.all<{ amount: number; loadKg: number | null }>(
    `SELECT s.amount, s.load_kg AS loadKg
     FROM set_log s
     JOIN workout_exercise e ON e.id = s.workout_exercise_id
     JOIN workout w ON w.id = e.workout_id
     WHERE e.slug = ? AND s.deleted_at IS NULL AND w.deleted_at IS NULL
     ORDER BY s.logged_at DESC LIMIT 1`,
    [slug],
  );
  return row ?? null;
}

export function discardSession(db: Db, id: string, now: number): void {
  db.run("UPDATE workout SET deleted_at = ?, updated_at = ? WHERE id = ?", [now, now, id]);
}

export function savePain(
  db: Db,
  p: { id: string; region: PainRegion; level: number; exerciseSlug: string | null; day: string },
  now: number,
): void {
  db.run(
    "INSERT INTO pain_log (id, region, level, exercise_slug, day, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    [p.id, p.region, p.level, p.exerciseSlug, p.day, now],
  );
}

const WARNING_SIGN = "warning-sign";

/** Chest pain, fainting and the like. Kept with the pain records, whatever the user was doing. */
export function saveWarningSign(db: Db, w: { id: string; day: string }, now: number): void {
  db.run("INSERT INTO pain_log (id, region, level, day, updated_at) VALUES (?, ?, 10, ?, ?)", [
    w.id, WARNING_SIGN, w.day, now,
  ]);
}

export function hasWarningSign(db: Db, day: string): boolean {
  return db.all("SELECT 1 FROM pain_log WHERE region = ? AND day = ? AND deleted_at IS NULL LIMIT 1", [
    WARNING_SIGN, day,
  ]).length > 0;
}

export function lastPainDay(db: Db, regions: readonly PainRegion[]): string | null {
  const [row] = db.all<{ day: string | null }>(
    `SELECT max(day) AS day FROM pain_log
     WHERE level > 0 AND deleted_at IS NULL AND region IN (${regions.map(() => "?").join(", ")})`,
    [...regions],
  );
  return row?.day ?? null;
}

export function saveCardio(db: Db, c: Cardio, now: number): void {
  db.run(
    `INSERT INTO cardio_log (id, day, kind, minutes, rounds, source, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       minutes = excluded.minutes, rounds = excluded.rounds, updated_at = excluded.updated_at`,
    [c.id, c.day, c.kind, c.minutes, c.rounds, c.source, now],
  );
}

export function deleteCardio(db: Db, id: string, now: number): void {
  db.run("UPDATE cardio_log SET deleted_at = ?, updated_at = ? WHERE id = ?", [now, now, id]);
}

export function cardioByDay(db: Db, day: string): Cardio[] {
  return db.all<Cardio>(
    `SELECT id, day, kind, minutes, rounds, source FROM cardio_log
     WHERE day = ? AND deleted_at IS NULL ORDER BY id`,
    [day],
  );
}

export function saveMeasurement(db: Db, m: Measurement, now: number): void {
  db.run(
    `INSERT INTO measurement (id, day, weight_kg, waist_cm, hip_cm, chest_cm, arm_cm, thigh_cm, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       weight_kg = excluded.weight_kg, waist_cm = excluded.waist_cm, hip_cm = excluded.hip_cm,
       chest_cm = excluded.chest_cm, arm_cm = excluded.arm_cm, thigh_cm = excluded.thigh_cm,
       updated_at = excluded.updated_at`,
    [m.id, m.day, m.weightKg, m.waistCm, m.hipCm, m.chestCm, m.armCm, m.thighCm, now],
  );
}

export function listMeasurements(db: Db): Measurement[] {
  return db.all<Measurement>(
    `SELECT id, day, weight_kg AS weightKg, waist_cm AS waistCm, hip_cm AS hipCm,
            chest_cm AS chestCm, arm_cm AS armCm, thigh_cm AS thighCm
     FROM measurement WHERE deleted_at IS NULL ORDER BY day`,
    [],
  );
}
