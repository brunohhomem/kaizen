import { requireNativeModule } from "expo";

type RestTimerNative = {
  start(endsAt: number, title: string, body: string): void;
  cancel(): void;
  canScheduleExact(): boolean;
  recentDelays(): number[];
};

const native = requireNativeModule<RestTimerNative>("RestTimer");

/** Shows the countdown notification and schedules the alert for `endsAt` (ms). Replaces any running rest. */
export function start(input: { endsAt: number; title: string; body: string }): void {
  native.start(input.endsAt, input.title, input.body);
}

/** Removes the notifications and the scheduled alert. */
export function cancel(): void {
  native.cancel();
}

export function canScheduleExact(): boolean {
  return native.canScheduleExact();
}

/** How late the last 10 alerts fired, in ms, newest first. */
export function recentDelays(): number[] {
  return native.recentDelays();
}
