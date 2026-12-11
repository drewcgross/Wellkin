import { describe, expect, test } from "vitest";
import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { moduleCapabilities, type ServerModule, serverModuleProblems } from "./server-module.ts";

function capability(id: string) {
  return defineCapability({
    id,
    kind: "query",
    description: "A test capability.",
    input: z.strictObject({}),
    output: z.object({}),
    handler: async () => ({}),
  });
}

function serverModule(overrides: Partial<ServerModule> = {}): ServerModule {
  return {
    id: "sleep",
    name: "modules.sleep.name",
    schema: "mod_sleep",
    migrations: "/migrations",
    capabilities: [capability("modules.sleep.listNights")],
    messages: { "modules.sleep.name": "Sleep" },
    ...overrides,
  };
}

describe("serverModuleProblems", () => {
  test("a manifest following the contract has none", () => {
    expect(serverModuleProblems(serverModule())).toEqual([]);
  });

  test("reports each way a manifest breaks the contract", () => {
    expect(
      serverModuleProblems(
        serverModule({
          id: "Sleep_Log",
          name: "Sleep",
          schema: "sleep",
          capabilities: [capability("modules.goals.listGoals")],
          messages: { "core.nav.sleep": "Sleep" },
        }),
      ),
    ).toEqual([
      "id Sleep_Log is not kebab-case",
      "schema sleep is not mod_Sleep_Log",
      "capability modules.goals.listGoals is not under modules.Sleep_Log.",
      "name Sleep is not a key of its messages",
      "message core.nav.sleep: invalid-owner",
    ]);
  });
});

describe("moduleCapabilities", () => {
  test("returns every module's capabilities in registry order", () => {
    const sleep = serverModule();
    const mood = serverModule({
      id: "mood",
      name: "modules.mood.name",
      schema: "mod_mood",
      capabilities: [capability("modules.mood.listEntries")],
      messages: { "modules.mood.name": "Mood" },
    });

    expect(moduleCapabilities([sleep, mood]).map(({ id }) => id)).toEqual([
      "modules.sleep.listNights",
      "modules.mood.listEntries",
    ]);
  });

  test("refuses a duplicate module id or a manifest that breaks the contract", () => {
    expect(() => moduleCapabilities([serverModule(), serverModule()])).toThrow(
      "Duplicate server module id: sleep",
    );
    expect(() => moduleCapabilities([serverModule({ schema: "sleep" })])).toThrow(
      "Module sleep breaks the module contract: schema sleep is not mod_sleep",
    );
  });
});
