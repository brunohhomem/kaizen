import { type Session, type WorkoutKey, WORKOUTS } from "@kaizen/core";

type Input = { open: Session | null; next: WorkoutKey; doneToday: boolean; suggestRest: boolean };

/** What the workout card says. There is always a button: the app suggests, it never blocks. */
export function strengthState({ open, next, doneToday, suggestRest }: Input) {
  if (open) {
    const total = WORKOUTS[open.workout].reduce((sum, e) => sum + e.sets, 0);
    return {
      title: `Treino ${open.workout} em andamento`,
      text: `${open.sets.length} de ${total} séries feitas`,
      button: "Continuar treino",
    };
  }
  if (doneToday) {
    return { title: "Treino de hoje feito", text: `O próximo é o treino ${next}.`, button: "Treinar de novo" };
  }
  if (suggestRest) {
    return {
      title: "Que tal descansar hoje?",
      text: `Você treinou ontem e anteontem. O próximo é o treino ${next}.`,
      button: "Começar treino",
    };
  }
  return {
    title: `Treino ${next}`,
    text: `Corpo todo, ${WORKOUTS[next].length} exercícios, uns 35 min`,
    button: "Começar treino",
  };
}
