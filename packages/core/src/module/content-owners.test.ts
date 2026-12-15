import { describe, expect, test } from "vitest";
import { coreCatalogue } from "../text/core-catalogue.ts";
import { coreMetadata } from "../text/core-metadata.ts";
import { contentOwners } from "./content-owners.ts";
import type { ServerModule } from "./server-module.ts";

const sleep: ServerModule = {
  id: "sleep",
  name: "modules.sleep.name",
  schema: "mod_sleep",
  migrations: "/migrations",
  capabilities: [],
  messages: { "modules.sleep.name": "Sleep" },
};

const content: ServerModule = {
  kind: "system",
  id: "content",
  name: "system.content.name",
  schema: "sys_content",
  migrations: "/migrations",
  capabilities: [],
  messages: { "system.content.name": "Content" },
  messageMetadata: { strict: true, entries: {} },
};

describe("contentOwners", () => {
  test("lists core, then each registered module in registry order, with its own text", () => {
    expect(contentOwners([sleep, content])).toEqual([
      { owner: "core", name: "core.name", catalogue: coreCatalogue, metadata: coreMetadata },
      { owner: "modules.sleep", name: "modules.sleep.name", catalogue: sleep.messages },
      {
        owner: "system.content",
        name: "system.content.name",
        catalogue: content.messages,
        metadata: content.messageMetadata,
      },
    ]);
  });

  test("a module left out of the registry owns no content", () => {
    expect(contentOwners([content]).map(({ owner }) => owner)).toEqual(["core", "system.content"]);
  });
});
