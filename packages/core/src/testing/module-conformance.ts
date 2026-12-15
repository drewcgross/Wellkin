import { describe, expect, test } from "vitest";
import { assertModuleIds } from "../module/module-ids.ts";
import { type ServerModule, serverModuleProblems } from "../module/server-module.ts";
import { type WebModule, webModuleProblems } from "../module/web-module.ts";

/**
 * The module conformance suite (spec #21 "Testing Decisions"), for wellness and system modules
 * alike. Every module calls it from a unit test with its two manifests; module-specific reference
 * data (such as a measure catalogue) is checked by the module's own tests.
 */
export function describeModuleConformance(manifests: { server: ServerModule; web: WebModule }) {
  const { server, web } = manifests;

  describe(`module ${server.id} conforms to the module contract`, () => {
    test("its server manifest has a kebab-case id, and its schema, capabilities and text under its owner", () => {
      expect(serverModuleProblems(server)).toEqual([]);
    });

    test("its web manifest keeps its routes under its URL prefix and contributes what its kind may", () => {
      expect(webModuleProblems(web)).toEqual([]);
    });

    test("its web and server manifests carry the same id and kind", () => {
      expect(() => assertModuleIds([server], [web])).not.toThrow();
      expect(web.kind ?? "wellness").toBe(server.kind ?? "wellness");
    });

    test("both manifests declare the same message catalogue", () => {
      expect(web.messages).toEqual(server.messages);
    });

    test("both manifests declare the same message metadata", () => {
      expect(web.messageMetadata).toEqual(server.messageMetadata);
    });
  });
}
