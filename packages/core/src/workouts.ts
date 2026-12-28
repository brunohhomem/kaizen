export type WorkoutKey = "A" | "B";

export type Target =
  | { kind: "reps"; min: number; max: number }
  | { kind: "seconds"; min: number; max: number };

export type ExerciseTemplate = {
  slug: string;
  name: string;
  sets: number;
  restSeconds: number;
  target: Target;
  usesLoad: boolean;
  /** Uses two dumbbells, so the load is the plates on each one. */
  pair: boolean;
  perSide: boolean;
  cue: string;
};

const REPS: Target = { kind: "reps", min: 8, max: 15 };
const HOLD: Target = { kind: "seconds", min: 15, max: 45 };

type Options = { target?: Target; usesLoad?: boolean; pair?: boolean; perSide?: boolean };

function exercise(slug: string, name: string, cue: string, options: Options = {}): ExerciseTemplate {
  return { slug, name, cue, sets: 2, restSeconds: 90, target: REPS, usesLoad: false, pair: false, perSide: false, ...options };
}

export const WORKOUTS: Record<WorkoutKey, ExerciseTemplate[]> = {
  A: [
    exercise("goblet-squat", "Agachamento com kettlebell no peito", "Peito aberto, joelhos na direção dos pés", { usesLoad: true }),
    exercise("trx-row", "Remada no TRX", "Corpo reto, puxe o peito até as mãos"),
    exercise("incline-push-up", "Flexão com mãos num apoio alto e firme", "Corpo reto, desça o peito até o apoio"),
    exercise("romanian-deadlift", "Levantamento romeno com halteres", "Quadril para trás, costas retas, halteres perto das pernas", { usesLoad: true, pair: true }),
    exercise("overhead-press", "Desenvolvimento com halteres", "Abdômen firme, empurre para cima sem arquear as costas", { usesLoad: true, pair: true }),
    exercise("plank", "Prancha", "Corpo reto, abdômen firme, respire normalmente", { target: HOLD }),
  ],
  B: [
    exercise("trx-lunge", "Afundo com apoio no TRX", "Desça reto, joelho da frente alinhado com o pé", { perSide: true }),
    exercise("one-arm-row", "Remada com 1 halter", "Costas retas, puxe o cotovelo para trás", { usesLoad: true, perSide: true }),
    exercise("floor-press", "Supino no chão com halteres", "Desça até os braços tocarem o chão, depois empurre", { usesLoad: true, pair: true }),
    exercise("glute-bridge", "Ponte de glúteo", "Suba o quadril e aperte os glúteos no alto"),
    exercise("lateral-raise", "Elevação lateral", "Suba até a altura dos ombros, sem balançar", { usesLoad: true, pair: true }),
    exercise("bar-hang", "Ficar pendurado na barra", "Ombros firmes; toque os pés no chão se precisar", { target: HOLD }),
  ],
};

export function nextWorkout(lastFinished: WorkoutKey | null): WorkoutKey {
  return lastFinished === "A" ? "B" : "A";
}
