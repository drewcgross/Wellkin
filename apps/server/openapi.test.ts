import { createRegistry, openApiDocument } from "@wellkin/core/server";
import { expect, test } from "vitest";
import { serverCapabilities } from "./capabilities.ts";

// The API contract lock: a capability change that alters the served API fails here until the
// committed document is regenerated (`pnpm api:update`) and reviewed with the change.
test("the served API matches the committed OpenAPI document", async () => {
  const document = openApiDocument(createRegistry(serverCapabilities));

  await expect(`${JSON.stringify(document, null, 2)}\n`).toMatchFileSnapshot("./openapi.json");
});
