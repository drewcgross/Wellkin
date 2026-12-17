import { expect, test } from "vitest";
import { parseShootArgs } from "./shoot-args.ts";

test("routes alone keep their query and gain a leading slash", () => {
  expect(parseShootArgs(["biometrics?record=", "/goals"])).toMatchObject({
    routes: ["/biometrics?record=", "/goals"],
    stories: [],
    persona: "long-history",
    widths: [1440, 390],
  });
});

test("each --story names one story, and needs no route", () => {
  expect(
    parseShootArgs(["--story", "account-avatar-dialog--initials", "--story", "app-frame--on-home"]),
  ).toMatchObject({
    routes: [],
    stories: ["account-avatar-dialog--initials", "app-frame--on-home"],
  });
});

test("routes and stories shoot in one run", () => {
  expect(parseShootArgs(["account/personal", "--story", "core-usermenu--default"])).toMatchObject({
    routes: ["/account/personal"],
    stories: ["core-usermenu--default"],
  });
});

test("--width replaces both default widths", () => {
  expect(parseShootArgs(["--story", "app-frame--on-home", "--width", "800"]).widths).toEqual([800]);
});

test.each([
  ["nothing to shoot", [], /at least one route or --story/],
  ["a Git Bash path for a route", ["C:/Program Files/Git/biometrics"], /drop the leading slash/],
  ["a story title, not its id", ["--story", "Account/Avatar dialog"], /story id/],
  ["an unknown persona", ["home", "--persona", "nobody"], /Unknown persona "nobody"/],
  ["an anchor that is no date", ["home", "--anchor", "soon"], /Invalid --anchor "soon"/],
  ["a width that is no number", ["home", "--width", "wide"], /Invalid --width "wide"/],
])("refuses %s", (_, argv, message) => {
  expect(() => parseShootArgs(argv)).toThrow(message);
});
