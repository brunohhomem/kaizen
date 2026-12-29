import { type Db, transaction } from "./schema";

export type Goals = { workoutsPerWeek: number; stepsPerDay: number };

export const DEFAULT_GOALS: Goals = { workoutsPerWeek: 4, stepsPerDay: 8000 };

const GOALS: { field: keyof Goals; key: string; min: number; max: number }[] = [
  { field: "workoutsPerWeek", key: "workouts_per_week", min: 1, max: 7 },
  { field: "stepsPerDay", key: "steps_per_day", min: 1000, max: 30_000 },
];

export function getGoals(db: Db): Goals {
  const rows = db.all<{ key: string; value: number }>("SELECT key, value FROM setting WHERE deleted_at IS NULL", []);
  const goals = { ...DEFAULT_GOALS };
  for (const { field, key } of GOALS) goals[field] = rows.find((r) => r.key === key)?.value ?? goals[field];
  return goals;
}

export function saveGoals(db: Db, g: Goals, newId: () => string, now: number): void {
  transaction(db, () => {
    for (const { field, key, min, max } of GOALS) {
      db.run(
        `INSERT INTO setting (id, key, value, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
         WHERE value <> excluded.value`,
        [newId(), key, Math.min(max, Math.max(min, g[field])), now],
      );
    }
  });
}

/** Days with a finished workout, in order. One without any set does not count. */
export function trainedDays(db: Db, from: string, to: string): string[] {
  return db
    .all<{ day: string }>(
      `SELECT DISTINCT day FROM workout w
       WHERE day BETWEEN ? AND ? AND finished_at IS NOT NULL AND deleted_at IS NULL AND EXISTS (
         SELECT 1 FROM set_log s JOIN workout_exercise e ON e.id = s.workout_exercise_id
         WHERE e.workout_id = w.id AND s.deleted_at IS NULL)
       ORDER BY day`,
      [from, to],
    )
    .map((row) => row.day);
}

export function saveDailySteps(
  db: Db,
  days: { day: string; steps: number }[],
  newId: () => string,
  now: number,
): void {
  transaction(db, () => {
    for (const { day, steps } of days) {
      db.run(
        `INSERT INTO daily_steps (id, day, steps, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (day) DO UPDATE SET steps = excluded.steps, updated_at = excluded.updated_at
         WHERE steps <> excluded.steps`,
        [newId(), day, steps, now],
      );
    }
  });
}

export function stepsOn(db: Db, day: string): number | null {
  const [row] = db.all<{ steps: number }>("SELECT steps FROM daily_steps WHERE day = ? AND deleted_at IS NULL", [day]);
  return row?.steps ?? null;
}
