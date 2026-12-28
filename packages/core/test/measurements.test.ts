import { expect, test } from "vitest";
import { parseDecimal } from "../src/index";

test("accepts comma and rejects junk", () => {
  expect(parseDecimal("80,5")).toBe(80.5);
  expect(parseDecimal(" 80 ")).toBe(80);
  for (const bad of ["", "abc", "8,0,5", "-80"]) expect(parseDecimal(bad)).toBeNull();
});
