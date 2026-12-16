import { expect, test } from "vitest";
import { generateClientSource } from "./client-codegen.ts";

function documentWith(operation: { id: string; path: string; input: object; output: object }) {
  return {
    components: {
      schemas: {
        Quantity: {
          type: "object",
          properties: { value: { type: "number" }, unit: { type: "string" } },
          required: ["value", "unit"],
        },
      },
    },
    paths: {
      [operation.path]: {
        post: {
          operationId: operation.id,
          description: "Log a reading.",
          "x-wellkin-kind": "command",
          requestBody: { content: { "application/json": { schema: operation.input } } },
          responses: {
            "2XX": {
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { ok: { type: "boolean", enum: [true] }, value: operation.output },
                  },
                },
              },
            },
          },
        },
      },
    },
  };
}

const logReading = (input: object, output: object = {}) =>
  generateClientSource(
    documentWith({
      id: "modules.biometrics.logReading",
      path: "/api/capabilities/modules/biometrics/logReading",
      input,
      output,
    }),
  );

test("each operation becomes a typed capability entry with its route and kind", () => {
  const source = logReading(
    {
      type: "object",
      properties: {
        measurement: { type: "string", enum: ["weight", "body-fat"] },
        note: { type: ["string", "null"], maxLength: 500 },
        tags: { type: "array", items: { type: "string" } },
      },
      required: ["measurement"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: { id: { type: "string", format: "uuid" }, count: { type: "integer" } },
      required: ["id", "count"],
    },
  );

  expect(source).toContain(`export interface Capabilities {
  /** Log a reading. */
  "modules.biometrics.logReading": {
    input: {
      measurement: "weight" | "body-fat";
      note?: string | null;
      tags?: string[];
    };
    output: {
      id: string;
      count: number;
    };
  };
}`);
  expect(source).toContain(`export const capabilityRoutes = {
  "modules.biometrics.logReading": {
    path: "/api/capabilities/modules/biometrics/logReading",
    kind: "command",
  },
} as const;`);
});

test("named schemas become exported types that references point at", () => {
  const source = logReading({ $ref: "#/components/schemas/Quantity" });

  expect(source).toContain(`export type Quantity = {
  value: number;
  unit: string;
};`);
  expect(source).toContain("input: Quantity;");
});

test("unions, constants, records, booleans and unconstrained values map to TypeScript", () => {
  const source = logReading({
    anyOf: [
      { type: "boolean" },
      { const: 3 },
      { type: "object", additionalProperties: { type: "number" } },
      { type: "null" },
      {},
    ],
  });

  expect(source).toContain(
    "input: boolean | 3 | {\n      [key: string]: number;\n    } | null | unknown;",
  );
});

test("a schema keyword the generator cannot express fails generation", () => {
  expect(() => logReading({ type: "object", patternProperties: { "^x": {} } })).toThrow(
    /patternProperties/,
  );
});
