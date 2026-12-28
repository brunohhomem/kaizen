export type DayPlan = { strength: boolean; rope: boolean; walks: number };

/** `day` is a local `YYYY-MM-DD`. Reading it as UTC keeps results independent of the device time zone. */
const utc = (day: string) => new Date(`${day}T00:00:00Z`);

export function dayPlan(day: string): DayPlan {
  const weekday = utc(day).getUTCDay();
  if (weekday === 0) return { strength: false, rope: false, walks: 1 };
  const strength = weekday % 2 === 1;
  return { strength, rope: !strength, walks: 2 };
}

export function daysBetween(from: string, to: string): number {
  return (utc(to).getTime() - utc(from).getTime()) / 86_400_000;
}
