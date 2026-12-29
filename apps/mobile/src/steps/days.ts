export type DailySteps = { day: string; steps: number };

type Group = { startTime: string; result: { COUNT_TOTAL: number } };

/** One entry per day, ending at `today`. Health Connect leaves out the days without data. */
export function toDailySteps(groups: Group[], today: string, days: number): DailySteps[] {
  const totals = new Map(groups.map((g) => [g.startTime.slice(0, 10), g.result.COUNT_TOTAL]));
  const last = new Date(`${today}T00:00:00Z`).getTime();
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(last - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, steps: totals.get(day) ?? 0 };
  });
}
