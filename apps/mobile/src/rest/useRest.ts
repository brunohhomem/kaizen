import { adjustRest, remainingSeconds } from "@kaizen/core";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import * as RestTimer from "../../modules/rest-timer";

type Rest = { endsAt: number; nextLabel: string };

/** The rest must keep working on screen even if the system refuses the notification. */
function syncNotification(rest: Rest | null) {
  try {
    if (rest) RestTimer.start({ endsAt: rest.endsAt, title: "Descanso", body: rest.nextLabel });
    else RestTimer.cancel();
  } catch (error) {
    console.warn("rest-timer", error);
  }
}

export function useRest() {
  const [rest, setRest] = useState<Rest | null>(null);
  const [now, setNow] = useState(Date.now);

  const remaining = rest ? remainingSeconds(rest.endsAt, now) : 0;
  const isResting = remaining > 0;

  useEffect(() => {
    if (!isResting) return;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 250);
    const subscription = AppState.addEventListener("change", tick);
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [isResting]);

  function update(next: Rest | null) {
    setNow(Date.now());
    setRest(next);
    syncNotification(next);
  }

  return {
    remaining,
    isResting,
    start(seconds: number, nextLabel: string) {
      update({ endsAt: Date.now() + seconds * 1000, nextLabel });
    },
    adjust(deltaSeconds: number) {
      if (rest) update({ ...rest, endsAt: adjustRest(rest.endsAt, deltaSeconds, Date.now()) });
    },
    skip() {
      update(null);
    },
  };
}
