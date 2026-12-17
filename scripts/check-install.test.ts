import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { installDrift } from "./check-install.ts";

const lockfile = readFileSync(new URL("./fixtures/pnpm-lock.yaml", import.meta.url), "utf8");
// What `pnpm install` records for the fixture: its last document.
const installed = lockfile.slice(lockfile.lastIndexOf("---\n") + "---\n".length);

test("an install of this lockfile is current", () => {
  expect(installDrift(lockfile, installed)).toBeUndefined();
});

test("a checkout with Windows line endings still matches its install", () => {
  expect(installDrift(lockfile.replaceAll("\n", "\r\n"), installed)).toBeUndefined();
});

test("no install says to run pnpm install", () => {
  expect(installDrift(lockfile, undefined)).toMatch(/pnpm install/);
});

test("an install of an older lockfile says to run pnpm install", () => {
  // A dependency bumped since the install: the lockfile moved, the install did not.
  const older = installed.replaceAll("1.3.0", "1.2.0");
  expect(installDrift(lockfile, older)).toMatch(/pnpm install/);
});

test("an install of pnpm's own document alone is not current", () => {
  // The first document is pnpm itself; matching it is not matching the project's packages.
  const first = lockfile.split("---\n")[1] ?? "";
  expect(installDrift(lockfile, first)).toMatch(/pnpm install/);
});
