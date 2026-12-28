import { type Session, type SetEntry, type StopReason } from "@kaizen/core";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { db } from "../db/database";
import { lastFinishedWorkout } from "../db/repositories";
import { newId, today } from "../device";
import { useRest } from "../rest/useRest";
import { createWorkoutFlow } from "./workoutFlow";

export function useWorkout() {
  const rest = useRest();
  // Safe to keep the first `start` and `skip`: neither reads state from the render that created it.
  const [flow] = useState(() =>
    createWorkoutFlow({ db, now: Date.now, newId, rest: { start: rest.start, cancel: rest.skip } }),
  );
  // The very first workout waits for the safety notes, so it only begins on request.
  const [session, setSession] = useState<Session | null>(
    () => flow.resume() ?? (lastFinishedWorkout(db) ? flow.begin(today()) : null),
  );

  // The process can survive the night with this screen open.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && session) setSession(flow.closeIfStale(session));
    });
    return () => subscription.remove();
  }, [flow, session]);

  return {
    session,
    rest,
    begin: () => setSession(flow.begin(today())),
    log: (input: Pick<SetEntry, "amount" | "loadKg" | "effort">) => session && setSession(flow.log(session, input)),
    skip: () => session && setSession(flow.skip(session)),
    stop: (reason: StopReason) => session && setSession(flow.stop(session, reason)),
  };
}
