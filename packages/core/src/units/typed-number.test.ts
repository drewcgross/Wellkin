import { expect, test } from "vitest";
import { readNumber } from "./typed-number.ts";

test.each([
  ["10", 10],
  ["7.5", 7.5],
  [".5", 0.5],
  // A comma is a decimal one only where it can't be setting thousands apart.
  ["7,5", 7.5],
  ["12,25", 12.25],
  [",5", 0.5],
  ["0,125", 0.125],
  ["1,000", 1000],
  ["1,000.5", 1000.5],
  ["12,500,000", 12_500_000],
])("%s is %d", (typed, value) => {
  expect(readNumber(typed)).toBe(value);
});

test.each([
  "",
  "ten",
  "-5",
  "1.2.3",
  "1.",
  "1,0000",
  "1234,567",
  "1,000,5",
  "1,00,000",
  "1.000,5",
  "1 000",
])("%j isn't read as another number", (typed) => {
  expect(readNumber(typed)).toBeUndefined();
});
