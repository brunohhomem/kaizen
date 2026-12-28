import { expect, test } from "vitest";
import { uuidv7 } from "../src/index";

test("uuidv7 carries version, variant and time order", () => {
  const r = new Uint8Array(10);
  expect(uuidv7(1, r)).toBe("00000000-0001-7000-8000-000000000000");
  expect(uuidv7(1_000, r) < uuidv7(2_000, r)).toBe(true);
});

test("uuidv7 keeps version and variant with any random bytes", () => {
  const r = new Uint8Array(10).fill(0xff);
  expect(uuidv7(1, r)).toBe("00000000-0001-7fff-bfff-ffffffffffff");
});
