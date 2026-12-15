import { describeModuleConformance } from "@wellkin/core/testing";
import { expect, test } from "vitest";
import { contentServer } from "../server.ts";
import { contentWeb } from "../web.ts";

describeModuleConformance({ server: contentServer, web: contentWeb });

test("the Content Studio's own text is strict: every parameter is described", () => {
  expect(contentServer.messageMetadata?.strict).toBe(true);
});
