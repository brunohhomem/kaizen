import { uuidv7 } from "@kaizen/core";
import { getRandomBytes } from "expo-crypto";

export const newId = () => uuidv7(Date.now(), getRandomBytes(10));

/** Today in the phone's time zone, as `YYYY-MM-DD`. */
export function today(): string {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
