/** Reads a non-negative number typed with comma or dot. Anything else is null. */
export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null;
}
