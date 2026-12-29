import type { Measurement } from "../db/repositories";

export type Field = Exclude<keyof Measurement, "id" | "day">;

export const LABELS: Record<Field, string> = {
  weightKg: "Peso",
  waistCm: "Cintura",
  hipCm: "Quadril",
  chestCm: "Peito",
  armRightCm: "Braço direito",
  armLeftCm: "Braço esquerdo",
  forearmRightCm: "Antebraço direito",
  forearmLeftCm: "Antebraço esquerdo",
  thighRightCm: "Coxa direita",
  thighLeftCm: "Coxa esquerda",
};

export const FIELDS = Object.keys(LABELS) as Field[];

export const unitOf = (field: Field) => (field === "weightKg" ? "kg" : "cm");

/** 78.5 becomes "78,5". */
export const formatValue = (n: number) => n.toFixed(1).replace(".", ",");

/** The sign is always there, because the change is what matters. */
export function formatChange(change: number, unit: string): string {
  const text = formatValue(Math.abs(change));
  if (text === "0,0") return "igual";
  return `${change > 0 ? "+" : "-"}${text} ${unit}`;
}

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export const weekdayName = (day: string) => WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()]!;
