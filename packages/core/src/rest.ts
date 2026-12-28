export function remainingSeconds(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export function adjustRest(endsAt: number, deltaSeconds: number, now: number): number {
  return Math.max(now, endsAt + deltaSeconds * 1000);
}
