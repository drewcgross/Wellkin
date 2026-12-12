import { describe, expect, test } from "vitest";
import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { createRegistry } from "../capability/registry.ts";
import { capabilityPath, openApiDocument } from "./openapi.ts";

const logReading = defineCapability({
  id: "modules.biometrics.logReading",
  kind: "command",
  description: "Log a reading of a measure.",
  input: z.strictObject({ measure: z.string(), value: z.number() }),
  output: z.object({ id: z.string() }),
  handler: () => Promise.resolve({ id: "r1" }),
});

const prefs = defineCapability({
  id: "core.prefs.get",
  kind: "query",
  description: "Get the user's preferences.",
  input: z.strictObject({}),
  output: z.object({ timeZone: z.string() }),
  handler: () => Promise.resolve({ timeZone: "UTC" }),
});

const document = openApiDocument(createRegistry([logReading, prefs]));

describe("openApiDocument", () => {
  test("declares one POST operation per capability at its slashed path", () => {
    expect(Object.keys(document.paths ?? {})).toEqual([
      "/api/capabilities/modules/biometrics/logReading",
      "/api/capabilities/core/prefs/get",
    ]);
    expect(Object.keys(document.paths?.["/api/capabilities/core/prefs/get"] ?? {})).toEqual([
      "post",
    ]);
  });

  test("carries the dotted id, tag, kind and description of each capability", () => {
    const module = document.paths?.["/api/capabilities/modules/biometrics/logReading"]?.post;
    const core = document.paths?.["/api/capabilities/core/prefs/get"]?.post;

    expect(module).toMatchObject({
      operationId: "modules.biometrics.logReading",
      tags: ["biometrics"],
      "x-wellkin-kind": "command",
      description: "Log a reading of a measure.",
    });
    expect(core).toMatchObject({
      operationId: "core.prefs.get",
      tags: ["core"],
      "x-wellkin-kind": "query",
      description: "Get the user's preferences.",
    });
  });

  test("takes the capability's input schema as the required JSON body", () => {
    const body =
      document.paths?.["/api/capabilities/modules/biometrics/logReading"]?.post?.requestBody;

    expect(body).toEqual({
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: { measure: { type: "string" }, value: { type: "number" } },
            required: ["measure", "value"],
            additionalProperties: false,
          },
        },
      },
    });
  });

  test("answers success with the ok envelope around the output and failures with the error envelope", () => {
    const responses = document.paths?.["/api/capabilities/core/prefs/get"]?.post?.responses;
    const schemaOf = (status: string) => responses?.[status]?.content?.["application/json"]?.schema;

    expect(schemaOf("2XX")).toMatchObject({
      type: "object",
      required: ["ok", "value"],
      properties: {
        ok: { type: "boolean", enum: [true] },
        value: {
          type: "object",
          properties: { timeZone: { type: "string" } },
          required: ["timeZone"],
        },
      },
    });
    expect(schemaOf("4XX")).toEqual({ $ref: "#/components/schemas/Failure" });
    expect(schemaOf("5XX")).toEqual({ $ref: "#/components/schemas/Failure" });
    expect(document.components?.schemas?.Failure).toMatchObject({
      required: ["ok", "error"],
      properties: {
        error: {
          properties: {
            code: {
              enum: [
                "invalid_input",
                "unauthenticated",
                "forbidden",
                "not_found",
                "conflict",
                "rule_violation",
                "unavailable",
                "internal",
              ],
            },
          },
        },
      },
    });
  });
});

describe("capabilityPath", () => {
  test("replaces every dot in the id with a slash under the prefix", () => {
    expect(capabilityPath("modules.biometrics.logReading")).toBe(
      "/api/capabilities/modules/biometrics/logReading",
    );
  });
});
