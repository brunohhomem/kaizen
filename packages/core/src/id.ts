/** UUIDv7: 48 bits of time followed by random bits, so ids sort by creation time. */
export function uuidv7(now: number, random: Uint8Array): string {
  if (random.length !== 10) throw new Error("uuidv7 needs 10 random bytes");
  const bytes = [...random];
  bytes[0] = (bytes[0]! & 0x0f) | 0x70;
  bytes[2] = (bytes[2]! & 0x3f) | 0x80;
  const hex =
    now.toString(16).padStart(12, "0") + bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}
