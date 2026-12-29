import type { ExerciseTemplate } from "@kaizen/core";

/** The load is only the plates, on each dumbbell when there are two. */
export const loadLabel = (exercise: ExerciseTemplate) =>
  exercise.pair ? "kg de anilhas em cada halter" : "kg de anilhas";
