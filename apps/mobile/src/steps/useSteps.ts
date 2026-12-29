import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { openHealthConnectSettings } from "react-native-health-connect";

import { db } from "../db/database";
import { saveDailySteps, stepsOn } from "../db/routine";
import { newId } from "../device";
import { readDailySteps, requestSteps, type StepsStatus, stepsStatus } from "./healthConnect";

const HISTORY_DAYS = 30;
/** Nobody answers the dialog this fast: the system refused without showing it. */
const NO_DIALOG_MS = 500;

/** Steps of `day`: first the saved value, then a new reading on focus and when the app comes back. */
export function useSteps(day: string) {
  const [status, setStatus] = useState<StepsStatus | "loading">("loading");
  const [steps, setSteps] = useState(() => stepsOn(db, day));

  const refresh = useCallback(async () => {
    setSteps(stepsOn(db, day));
    try {
      const current = await stepsStatus();
      if (current === "granted") {
        // A day without data is not a day with zero steps, and must not erase a saved total.
        const days = (await readDailySteps(HISTORY_DAYS)).filter((d) => d.steps > 0);
        saveDailySteps(db, days, newId, Date.now());
        setSteps(stepsOn(db, day));
      }
      setStatus(current);
    } catch (error) {
      console.warn("steps", error);
      setStatus((previous) => (previous === "loading" ? "granted" : previous));
    }
  }, [day]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const subscription = AppState.addEventListener("change", (s) => s === "active" && void refresh());
      return () => subscription.remove();
    }, [refresh]),
  );

  async function connect() {
    try {
      const askedAt = Date.now();
      const answer = await requestSteps();
      if (answer === "denied" && Date.now() - askedAt < NO_DIALOG_MS) openHealthConnectSettings();
    } catch (error) {
      console.warn("steps", error);
    }
    await refresh();
  }

  return { status, steps, connect };
}
