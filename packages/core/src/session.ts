import { type WorkoutKey, WORKOUTS } from "./workouts";

/** How many more reps the user could still do. */
export type Effort = "0-1" | "2-3" | "4+";
export type StopReason = "time" | "tired" | "pain" | "warning-sign";
export type PainRegion =
  | "foot"
  | "ankle"
  | "shin"
  | "calf"
  | "knee"
  | "hip"
  | "back"
  | "shoulder"
  | "elbow"
  | "wrist"
  | "neck"
  | "other";

export type SetEntry = {
  id: string;
  exerciseIndex: number;
  setIndex: number;
  /** Reps or seconds, depending on the exercise target. */
  amount: number;
  /** Plates only, per implement. */
  loadKg: number | null;
  effort: Effort;
  loggedAt: number;
};

export type Session = {
  id: string;
  workout: WorkoutKey;
  day: string;
  startedAt: number;
  sets: SetEntry[];
  skipped: number[];
  finishedAt: number | null;
  stopReason: StopReason | null;
};

export type Step = { exerciseIndex: number; setIndex: number };

const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

export function startSession(input: { id: string; workout: WorkoutKey; day: string; now: number }): Session {
  return {
    id: input.id,
    workout: input.workout,
    day: input.day,
    startedAt: input.now,
    sets: [],
    skipped: [],
    finishedAt: null,
    stopReason: null,
  };
}

/** Next set to do, or null when everything is done or skipped. */
export function currentStep(s: Session): Step | null {
  for (const [exerciseIndex, exercise] of WORKOUTS[s.workout].entries()) {
    if (s.skipped.includes(exerciseIndex)) continue;
    const done = s.sets.filter((e) => e.exerciseIndex === exerciseIndex).length;
    if (done < exercise.sets) return { exerciseIndex, setIndex: done };
  }
  return null;
}

/** Ignores an entry that is not the current step, so a double tap logs one set. */
export function logSet(s: Session, entry: SetEntry): Session {
  const step = currentStep(s);
  if (s.finishedAt !== null || !step) return s;
  if (entry.exerciseIndex !== step.exerciseIndex || entry.setIndex !== step.setIndex) return s;
  return { ...s, sets: [...s.sets, entry] };
}

export function skipExercise(s: Session, exerciseIndex: number): Session {
  if (s.finishedAt !== null || s.skipped.includes(exerciseIndex)) return s;
  return { ...s, skipped: [...s.skipped, exerciseIndex] };
}

export function finish(s: Session, now: number, stopReason?: StopReason): Session {
  if (s.finishedAt !== null) return s;
  return { ...s, finishedAt: now, stopReason: stopReason ?? null };
}

/** Still open, but with no activity for 12 h or more: the user forgot to finish it. */
export function isStale(s: Session, now: number): boolean {
  const lastActivity = s.sets.at(-1)?.loggedAt ?? s.startedAt;
  return s.finishedAt === null && now - lastActivity >= STALE_AFTER_MS;
}
