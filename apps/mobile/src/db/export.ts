import type { Db } from "./schema";

const TABLES = [
  "workout",
  "workout_exercise",
  "set_log",
  "pain_log",
  "cardio_log",
  "measurement",
  "setting",
  "daily_steps",
  "walk_segment",
  "walk_point",
] as const;

export type ExportedData = { version: 1; exportedAt: number; tables: Record<string, unknown[]> };

/** Everything in the database. Deleted rows go too, so a future import can tell them apart. */
export function exportData(db: Db, now: number): ExportedData {
  return {
    version: 1,
    exportedAt: now,
    tables: Object.fromEntries(TABLES.map((table) => [table, db.all(`SELECT * FROM ${table}`, [])])),
  };
}
