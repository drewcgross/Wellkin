import { expect, test } from "vitest";
import { ROUTINE_NAME_MAX } from "../../routine/routine-document.ts";
import { copyNameOf } from "./copy-name.ts";

const named = (name: string) => `${name} (copy)`;
const nameOf = (name: string) => copyNameOf(name, named);
const lengthOf = (text: string) => Array.from(text).length;
const ROOM = ROUTINE_NAME_MAX - lengthOf(" (copy)");

test("says it is a copy after the whole name where that fits", () => {
  expect(nameOf("Push day")).toBe("Push day (copy)");
  expect(nameOf("x".repeat(ROOM))).toBe(`${"x".repeat(ROOM)} (copy)`);
});

test("cuts a longer name after a word, without the comma that followed it", () => {
  const words = `Thursday with everyone, ${"y".repeat(ROOM)}`;
  expect(nameOf(words)).toBe("Thursday with everyone (copy)");
  // The word that ends exactly where the room does stays whole.
  expect(nameOf(`${"x".repeat(ROOM)} y`)).toBe(`${"x".repeat(ROOM)} (copy)`);
});

test("cuts one long word where the room ends", () => {
  expect(nameOf("x".repeat(ROUTINE_NAME_MAX))).toBe(`${"x".repeat(ROOM)} (copy)`);
});

test("counts characters as the server does, and keeps an emoji whole", () => {
  // Each arm is one character to the server and two in a script's length.
  expect(nameOf("💪".repeat(ROOM))).toBe(`${"💪".repeat(ROOM)} (copy)`);
  const family = "👩‍👩‍👧";
  const cut = nameOf(family.repeat(ROOM));
  expect(cut).toBe(`${family.repeat(Math.floor(ROOM / lengthOf(family)))} (copy)`);
  expect(lengthOf(cut)).toBeLessThanOrEqual(ROUTINE_NAME_MAX);
});

test.each([
  ["words", `Every other Thursday ${"with everyone ".repeat(9)}`.slice(0, ROOM).trimEnd()],
  ["one word", "x".repeat(ROOM)],
])("a copy of a copy never has the same name: %s", (_kind, name) => {
  const copy = nameOf(name.padEnd(ROOM, "z"));
  expect(lengthOf(copy)).toBe(ROUTINE_NAME_MAX);
  const again = nameOf(copy);
  expect(again).not.toBe(copy);
  expect(again).toMatch(/[^ ] \(copy\)$/);
  expect(lengthOf(again)).toBeLessThanOrEqual(ROUTINE_NAME_MAX);
});
