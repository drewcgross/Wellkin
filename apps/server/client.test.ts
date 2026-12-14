import { createRegistry, generateClientSource, openApiDocument } from "@wellkin/core/server";
import { expect, test } from "vitest";
import { serverCapabilities } from "./capabilities.ts";

// The client drift lock: the typed client is generated from the served API's OpenAPI document.
// A capability change fails here until the client is regenerated (`pnpm api:update`).
test("the typed client matches the served API's OpenAPI document", async () => {
  const source = generateClientSource(openApiDocument(createRegistry(serverCapabilities)));

  await expect(source).toMatchFileSnapshot("../../packages/client/src/capabilities.gen.ts");
});
