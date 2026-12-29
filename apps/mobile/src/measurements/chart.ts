import { daysBetween } from "@kaizen/core";

/** A shorter scale would make the normal variation of a day look like a big change. */
const MIN_SPAN = 4;

/** Where each value goes in a `width` by `height` chart. `values` are in date order. */
export function chartPoints(
  values: { day: string; value: number }[],
  width: number,
  height: number,
): { x: number; y: number; day: string }[] {
  if (values.length === 0) return [];
  const first = values[0]!.day;
  const days = daysBetween(first, values.at(-1)!.day);
  const numbers = values.map((v) => v.value);
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  const top = (min + max) / 2 + Math.max(MIN_SPAN, max - min) / 2;
  const span = Math.max(MIN_SPAN, max - min);
  return values.map(({ day, value }) => ({
    x: days === 0 ? width / 2 : (daysBetween(first, day) / days) * width,
    y: ((top - value) / span) * height,
    day,
  }));
}
