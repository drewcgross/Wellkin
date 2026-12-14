import { expect, test } from "vitest";
import { coreCatalogue, createTranslator, ErrorCode } from "../../../index.ts";
import { errorToastText } from "../../../web.ts";

const t = createTranslator({ bundled: coreCatalogue });
const copyFor = (code: ErrorCode) => t(errorToastText(code).key);

test("a conflict prompts a reload", () => {
  expect(copyFor("conflict")).toBe(
    "This changed since you opened it. Reload to see the latest version.",
  );
});

test("an unavailable module reassures that the data is safe", () => {
  expect(copyFor("unavailable")).toBe(
    "This part of Wellkin isn't available right now. Your data is safe.",
  );
});

test("an internal error says nothing was saved", () => {
  expect(copyFor("internal")).toBe("Something went wrong. Nothing was saved.");
});

test("any other failure says the change was not saved", () => {
  expect(copyFor("forbidden")).toBe("Your change couldn't be saved.");
});
