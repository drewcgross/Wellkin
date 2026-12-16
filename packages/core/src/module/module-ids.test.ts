import { describe, expect, test } from "vitest";
import { assertModuleIds, moduleSchemaOf } from "./module-ids.ts";

describe("assertModuleIds", () => {
  test("accepts web and server manifests registering the same modules", () => {
    expect(() =>
      assertModuleIds(
        [{ id: "biometrics" }, { id: "goals" }],
        [{ id: "goals" }, { id: "biometrics" }],
      ),
    ).not.toThrow();
  });

  test("rejects a module id registered twice", () => {
    expect(() => assertModuleIds([{ id: "goals" }, { id: "goals" }], [{ id: "goals" }])).toThrow(
      "Duplicate server module id: goals",
    );
    expect(() => assertModuleIds([{ id: "goals" }], [{ id: "goals" }, { id: "goals" }])).toThrow(
      "Duplicate web module id: goals",
    );
  });

  test("rejects a module registered on only one side", () => {
    expect(() =>
      assertModuleIds([{ id: "biometrics" }, { id: "goals" }], [{ id: "goals" }]),
    ).toThrow("Module biometrics has a server manifest but no web manifest");
    expect(() => assertModuleIds([{ id: "goals" }], [{ id: "goals" }, { id: "sleep" }])).toThrow(
      "Module sleep has a web manifest but no server manifest",
    );
  });
});

describe("moduleSchemaOf", () => {
  test("maps a wellness or system module capability to its module's schema and anything else to none", () => {
    expect(moduleSchemaOf("modules.body-comp.listMeasurements")).toBe("mod_body-comp");
    expect(moduleSchemaOf("modules.biometrics.listMeasurements")).toBe("mod_biometrics");
    expect(moduleSchemaOf("system.content.listOwners")).toBe("sys_content");
    expect(moduleSchemaOf("core.prefs.get")).toBeUndefined();
  });
});
