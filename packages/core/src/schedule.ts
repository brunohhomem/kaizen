export type DayPlan = { strength: boolean; rope: boolean; walks: number };

/** `day` is a local `YYYY-MM-DD`. Reading it as UTC keeps the weekday independent of the device time zone. */
export function dayPlan(day: string): DayPlan {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  if (weekday === 0) return { strength: false, rope: false, walks: 1 };
  const strength = weekday % 2 === 1;
  return { strength, rope: !strength, walks: 2 };
}
