import { expect, test } from "vitest";
import type { TextDescriptor } from "../../index.ts";

const bundled = {
  "core.actions.dismiss": "Dismiss",
  "core.home.greeting": "Hello, {name}",
} as const;

test("a descriptor is typed by its catalogue", () => {
  const plain: TextDescriptor<typeof bundled> = { key: "core.actions.dismiss" };
  const withParams: TextDescriptor<typeof bundled> = {
    key: "core.home.greeting",
    values: { name: "Ana" },
  };
  // @ts-expect-error a message with params requires them
  const missing: TextDescriptor<typeof bundled> = { key: "core.home.greeting" };
  // @ts-expect-error an unknown key is rejected
  const unknown: TextDescriptor<typeof bundled> = { key: "core.nope" };
  // @ts-expect-error a param of the wrong type is rejected
  const wrong: TextDescriptor<typeof bundled> = { key: "core.home.greeting", values: { name: 1 } };
  expect([plain, withParams, missing, unknown, wrong].map((text) => text.key)).toEqual([
    "core.actions.dismiss",
    "core.home.greeting",
    "core.home.greeting",
    "core.nope",
    "core.home.greeting",
  ]);
});
