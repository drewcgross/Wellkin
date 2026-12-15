import { describe, expect, test } from "vitest";
import { assertModuleIds } from "../module/module-ids.ts";
import { type ServerModule, serverModuleProblems } from "../module/server-module.ts";
import { type WebModule, webModuleProblems } from "../module/web-module.ts";

/**
 * The wellness module conformance suite (spec #21 "Testing Decisions"). Every module calls it
 * from a unit test with its two manifests; module-specific reference data (such as a measure
 * catalogue) is checked by the module's own tests.
 */
export function describeModuleConformance(manifests: { server: ServerModule; web: WebModule }) {
  const { server, web } = manifests;

  describe(`module ${server.id} conforms to the wellness module contract`, () => {
    test("its server manifest has a kebab-case id, mod_<id> schema and modules.<id>.* capabilities", () => {
      expect(serverModuleProblems(server)).toEqual([]);
    });

    test("its web manifest keeps nav and routes under /<id>", () => {
      expect(webModuleProblems(web)).toEqual([]);
    });

    test("its web and server manifests carry the same id", () => {
      expect(() => assertModuleIds([server], [web])).not.toThrow();
    });

    test("both manifests declare the same message catalogue", () => {
      expect(web.messages).toEqual(server.messages);
    });

    test("both manifests declare the same message metadata", () => {
      expect(web.messageMetadata).toEqual(server.messageMetadata);
    });
  });
}
