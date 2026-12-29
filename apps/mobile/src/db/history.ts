import { type Cardio, walksBefore } from "./repositories";
import type { Db } from "./schema";

export type PastDay = { day: string; steps: number | null; walks: Cardio[] };

/** Days before `today` with steps or walks, newest first. Older than the app, they have only the steps. */
export function pastDays(db: Db, today: string): PastDay[] {
  const days = new Map<string, PastDay>();
  const at = (day: string) => {
    const entry = days.get(day) ?? { day, steps: null, walks: [] };
    days.set(day, entry);
    return entry;
  };
  const steps = db.all<{ day: string; steps: number }>(
    "SELECT day, steps FROM daily_steps WHERE day < ? AND deleted_at IS NULL",
    [today],
  );
  for (const row of steps) at(row.day).steps = row.steps;
  for (const walk of walksBefore(db, today)) at(walk.day).walks.push(walk);
  return [...days.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
}
