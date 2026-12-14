import { assertModuleIds } from "@wellkin/core";
import { expect, test } from "vitest";
import { webModules } from "../web/modules.ts";
import { serverModules } from "./modules.ts";

// The server and SPA start separately, so each validates its own half at startup; this locks
// the two halves of the registry to the same modules.
test("the server and the SPA register the same wellness modules", () => {
  expect(() => assertModuleIds(serverModules, webModules)).not.toThrow();
});
