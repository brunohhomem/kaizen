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

function saveOrDiscard(db: Db, s: Session, now: number) {
  if (s.finishedAt !== null && s.sets.length === 0) discardSession(db, s.id, now);
  else saveSession(db, s, now);
}

/** Ends a forgotten workout at its last set. Any other session comes back untouched. */
function closeIfStale(db: Db, s: Session, now: number): Session {
  if (!isStale(s, now)) return s;
  const closed = finish(s, s.sets.at(-1)?.loggedAt ?? s.startedAt, "time");
  saveOrDiscard(db, closed, now);
  return closed;
}

/** The workout to continue, if any. Closes one that was forgotten or has nothing left to do. */
export function resumeSession(db: Db, now: number): Session | null {
  const open = findOpenSession(db);
  if (!open) return null;
  const s = closeIfStale(db, open, now);
  if (s.finishedAt !== null) return null;
  if (currentStep(s)) return s;
  saveOrDiscard(db, finish(s, s.sets.at(-1)?.loggedAt ?? now), now);
  return null;
}

/** Everything that happens when the user acts on a workout. Has no React, so it can be tested. */
export function createWorkoutFlow({ db, rest, now, newId }: Deps) {
  /** Saves the session, ending it first when there is nothing left to do. */
  function settle(s: Session): Session {
    const settled = currentStep(s) ? s : finish(s, now());
    saveOrDiscard(db, settled, now());
    if (settled.finishedAt !== null) rest.cancel();
    return settled;
  }

  return {
    resume: () => resumeSession(db, now()),
    closeIfStale: (s: Session) => closeIfStale(db, s, now()),

    begin(day: string): Session {
      const open = resumeSession(db, now());
      if (open) return open;
      const s = startSession({ id: newId(), workout: nextWorkout(lastFinishedWorkout(db)), day, now: now() });
      saveSession(db, s, now());
      return s;
    },

    log(session: Session, input: Pick<SetEntry, "amount" | "loadKg" | "effort">): Session {
      const s = closeIfStale(db, session, now());
      const step = currentStep(s);
      if (!step || s.finishedAt !== null) return s;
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

    skip(session: Session): Session {
      const s = closeIfStale(db, session, now());
      const step = currentStep(s);
      return step && s.finishedAt === null ? settle(skipExercise(s, step.exerciseIndex)) : s;
    },

    stop(s: Session, reason: StopReason): Session {
      const stopped = finish(s, now(), reason);
      saveOrDiscard(db, stopped, now());
      rest.cancel();
      return stopped;
    },
  };
}
