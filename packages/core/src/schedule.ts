/** `day` is a local `YYYY-MM-DD`. Reading it as UTC keeps results independent of the device time zone. */
export const utc = (day: string) => new Date(`${day}T00:00:00Z`);

export function daysBetween(from: string, to: string): number {
  return (utc(to).getTime() - utc(from).getTime()) / 86_400_000;
}
