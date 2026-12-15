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

function systemModule(overrides: Partial<ServerModule> = {}): ServerModule {
  return {
    kind: "system",
    id: "content",
    name: "system.content.name",
    schema: "sys_content",
    migrations: "/migrations",
    capabilities: [capability("system.content.listOwners")],
    messages: { "system.content.name": "Content" },
    ...overrides,
  };
}

function scale(min: number, max: number) {
  return {
    id: "modules.sleep.restfulness",
    name: "modules.sleep.name",
    scale: { min, max },
    values: "modules.sleep.listNights",
  };
}

describe("serverModuleProblems", () => {
  test("a manifest following the contract has none", () => {
    expect(serverModuleProblems(serverModule())).toEqual([]);
  });

  test("reports metadata that disagrees with its messages, by parameter where it has one", () => {
    expect(
      serverModuleProblems(
        serverModule({
          messages: { "modules.sleep.name": "Sleep", "modules.sleep.hours": "{hours} hours" },
          messageMetadata: {
            entries: { "modules.sleep.title": { presentation: "notification" } },
          },
        }),
      ),
    ).toEqual([
      "message modules.sleep.title: unknown-key",
      "message modules.sleep.hours: undescribed-parameter hours",
    ]);
  });

  test("reports each parameter of a module that declares no metadata", () => {
    expect(
      serverModuleProblems(
        serverModule({
          messages: { "modules.sleep.name": "Sleep", "modules.sleep.hours": "{hours} hours" },
        }),
      ),
    ).toEqual(["message modules.sleep.hours: undescribed-parameter hours"]);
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

  test("checks each metric's id, name and values capability against the module", () => {
    const metric = {
      id: "modules.sleep.duration",
      name: "modules.sleep.name",
      dimension: "mass",
      canonicalUnit: "kg",
      precision: { kg: 0.1, lb: 0.1 },
      kind: "level",
      values: "modules.sleep.listNights",
    } as const;
    expect(serverModuleProblems(serverModule({ metrics: [metric] }))).toEqual([]);
    expect(
      serverModuleProblems(
        serverModule({
          metrics: [
            {
              ...metric,
              id: "modules.mood.duration",
              name: "modules.sleep.duration",
              values: "modules.sleep.metricValues",
            },
          ],
        }),
      ),
    ).toEqual([
      "metric modules.mood.duration is not under modules.sleep.",
      "metric modules.mood.duration: name modules.sleep.duration is not a key of its messages",
      "metric modules.mood.duration: values capability modules.sleep.metricValues is not the module's",
    ]);
  });

  test("a metric named in the user's own text needs no message", () => {
    expect(
      serverModuleProblems(
        serverModule({
          metrics: [
            {
              id: "modules.sleep.restfulness",
              name: { text: "Restfulness" },
              scale: { min: 0, max: 5 },
              values: "modules.sleep.listNights",
            },
          ],
        }),
      ),
    ).toEqual([]);
  });

  test("a scale metric's bounds are whole numbers, low to high", () => {
    expect(serverModuleProblems(serverModule({ metrics: [scale(5, 5), scale(0, 2.5)] }))).toEqual([
      "metric modules.sleep.restfulness: scale 5 to 5 is not whole numbers, low to high",
      "metric modules.sleep.restfulness: scale 0 to 2.5 is not whole numbers, low to high",
    ]);
  });

  test("its user-metrics capability must be its own", () => {
    expect(serverModuleProblems(serverModule({ userMetrics: "modules.sleep.listNights" }))).toEqual(
      [],
    );
    expect(serverModuleProblems(serverModule({ userMetrics: "modules.sleep.metrics" }))).toEqual([
      "user metrics capability modules.sleep.metrics is not the module's",
    ]);
  });

  test("a metric's canonical unit must measure its dimension", () => {
    expect(
      serverModuleProblems(
        serverModule({
          metrics: [
            {
              id: "modules.sleep.duration",
              name: "modules.sleep.name",
              dimension: "length",
              canonicalUnit: "kg",
              precision: { kg: 0.1 },
              kind: "level",
              values: "modules.sleep.listNights",
            },
          ],
        }),
      ),
    ).toEqual(["metric modules.sleep.duration: unit kg does not measure length"]);
  });
});

describe("serverModuleProblems for a system module", () => {
  test("a system module keeps its schema, capabilities and messages under system.<id>", () => {
    expect(serverModuleProblems(systemModule())).toEqual([]);
  });

  test("reports a schema, capabilities or messages of a wellness module's form", () => {
    expect(
      serverModuleProblems(
        systemModule({
          schema: "mod_content",
          capabilities: [capability("modules.content.listOwners")],
          name: "modules.content.name",
          messages: { "modules.content.name": "Content" },
        }),
      ),
    ).toEqual([
      "schema mod_content is not sys_content",
      "capability modules.content.listOwners is not under system.content.",
      "message modules.content.name: wrong-owner",
    ]);
  });

  test("offers no metrics, since it owns no wellness data", () => {
    expect(
      serverModuleProblems(
        systemModule({
          metrics: [
            {
              id: "system.content.edits",
              name: "system.content.name",
              scale: { min: 0, max: 5 },
              values: "system.content.listOwners",
            },
          ],
          userMetrics: "system.content.listOwners",
        }),
      ),
    ).toEqual(["a system module offers no metrics", "a system module offers no user metrics"]);
  });
});

describe("moduleCapabilities", () => {
  test("gives capabilities that depend on the registry every registered module", () => {
    const overRegistry = systemModule({
      capabilities: (registered) => [
        capability(`system.content.${registered.map(({ id }) => id).join("And")}`),
      ],
    });

    expect(moduleCapabilities([serverModule(), overRegistry]).map(({ id }) => id)).toEqual([
      "modules.sleep.listNights",
      "system.content.sleepAndcontent",
    ]);
  });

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
