import {
  currentStep,
  finish,
  isStale,
  logSet,
  nextWorkout,
  type Session,
  type SetEntry,
  skipExercise,
  startSession,
  type StopReason,
  WORKOUTS,
} from "@kaizen/core";

import { discardSession, findOpenSession, lastFinishedWorkout, saveSession } from "../db/repositories";
import type { Db } from "../db/schema";

export type RestPort = {
  start(seconds: number, nextLabel: string): void;
  cancel(): void;
};

type Deps = { db: Db; rest: RestPort; now(): number; newId(): string };

/** Everything that happens when the user acts on a workout. Has no React, so it can be tested. */
export function createWorkoutFlow({ db, rest, now, newId }: Deps) {
  function saveOrDiscard(s: Session) {
    if (s.finishedAt !== null && s.sets.length === 0) discardSession(db, s.id, now());
    else saveSession(db, s, now());
  }

  /** Saves the session, ending it first when there is nothing left to do. */
  function settle(s: Session): Session {
    const settled = currentStep(s) ? s : finish(s, now());
    saveOrDiscard(settled);
    if (settled.finishedAt !== null) rest.cancel();
    return settled;
  }

  /** The open workout, if any. One forgotten for hours is closed instead of resumed. */
  function resume(): Session | null {
    const s = findOpenSession(db);
    if (!s || !isStale(s, now())) return s;
    saveOrDiscard(finish(s, s.sets.at(-1)?.loggedAt ?? s.startedAt, "time"));
    return null;
  }

  return {
    resume,

    begin(day: string): Session {
      const open = resume();
      if (open) return open;
      const s = startSession({ id: newId(), workout: nextWorkout(lastFinishedWorkout(db)), day, now: now() });
      saveSession(db, s, now());
      return s;
    },

    log(s: Session, input: Pick<SetEntry, "amount" | "loadKg" | "effort">): Session {
      const step = currentStep(s);
      if (!step) return s;
      const settled = settle(logSet(s, { ...input, ...step, id: newId(), loggedAt: now() }));

      const next = currentStep(settled);
      if (next && settled.finishedAt === null) {
        const exercises = WORKOUTS[settled.workout];
        try {
          rest.start(
            exercises[step.exerciseIndex]!.restSeconds,
            `${exercises[next.exerciseIndex]!.name} · série ${next.setIndex + 1}`,
          );
        } catch (error) {
          console.warn("rest", error); // the set is already saved
        }
      }
      return settled;
    },

    skip(s: Session): Session {
      const step = currentStep(s);
      return step ? settle(skipExercise(s, step.exerciseIndex)) : s;
    },

    stop(s: Session, reason: StopReason): Session {
      const stopped = finish(s, now(), reason);
      saveOrDiscard(stopped);
      rest.cancel();
      return stopped;
    },
  };
}
