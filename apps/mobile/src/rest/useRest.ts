import { adjustRest, remainingSeconds } from "@kaizen/core";
import Storage from "expo-sqlite/kv-store";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import * as RestTimer from "../../modules/rest-timer";

type Rest = { endsAt: number; nextLabel: string };

const STORAGE_KEY = "rest";

/** The rest that was running when the screen closed or the app was killed. */
function restore(): Rest | null {
  try {
    const rest = JSON.parse(Storage.getItemSync(STORAGE_KEY) ?? "null") as Rest | null;
    return rest && rest.endsAt > Date.now() ? rest : null;
  } catch {
    return null;
  }
}

function remember(rest: Rest | null) {
  try {
    if (rest) Storage.setItemSync(STORAGE_KEY, JSON.stringify(rest));
    else Storage.removeItemSync(STORAGE_KEY);
  } catch (error) {
    console.warn("rest storage", error);
  }
}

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
  const [rest, setRest] = useState<Rest | null>(restore);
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
    remember(next);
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
