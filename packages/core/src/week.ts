import { utc } from "./schedule";

const DAY_MS = 86_400_000;

export const addDays = (day: string, n: number) => new Date(utc(day).getTime() + n * DAY_MS).toISOString().slice(0, 10);

/** The 7 days of the week that has `day`, from Monday to Sunday. */
export function weekDays(day: string): string[] {
  const sinceMonday = (utc(day).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(day, i - sinceMonday));
}

/** True after training on the two days before today. Only a suggestion: it never blocks a workout. */
export function suggestRest(trainedDays: readonly string[], today: string): boolean {
  const trained = (daysAgo: number) => trainedDays.includes(addDays(today, -daysAgo));
  return !trained(0) && trained(1) && trained(2);
}
