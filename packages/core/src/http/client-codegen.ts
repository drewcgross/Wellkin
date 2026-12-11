import { isSchema, type JsonSchema, refName, typeOf } from "./json-schema-ts.ts";

const HEADER = `// Generated from the OpenAPI document by \`pnpm api:update\`. Never edit by hand (ADR 0003).
// A capability change that alters this file fails \`pnpm check\` until it is regenerated.`;

interface Operation {
  id: string;
  path: string;
  kind: string;
  description: string | undefined;
  input: unknown;
  output: unknown;
}

/**
 * The typed client's source for an OpenAPI document made by `openApiDocument`: a
 * `Capabilities` type map (id → input/output) and the `capabilityRoutes` each call is sent to.
 * Pure, so the drift lock can regenerate and compare it on every check.
 */
export function generateClientSource(document: object): string {
  const schemas = record(record(document).components).schemas;
  const named = Object.entries(record(schemas)).map(
    ([name, schema]) =>
      `export type ${refName(`#/components/schemas/${name}`)} = ${typeOf(schema)};`,
  );
  const operations = operationsOf(document).toSorted((a, b) => a.id.localeCompare(b.id));

  const entries = operations.map((operation) => {
    const doc =
      operation.description === undefined
        ? ""
        : `  /** ${operation.description.replaceAll("*/", "*\\/")} */\n`;
    return `${doc}  ${JSON.stringify(operation.id)}: {
    input: ${typeOf(operation.input, 2)};
    output: ${typeOf(operation.output, 2)};
  };`;
  });
  const routes = operations.map(
    (operation) => `  ${JSON.stringify(operation.id)}: {
    path: ${JSON.stringify(operation.path)},
    kind: ${JSON.stringify(operation.kind)},
  },`,
  );

  return [
    HEADER,
    ...named,
    `export interface Capabilities {\n${entries.join("\n")}\n}`,
    `export const capabilityRoutes = {\n${routes.join("\n")}\n} as const;`,
  ]
    .join("\n\n")
    .concat("\n");
}

function operationsOf(document: object): Operation[] {
  return Object.entries(record(record(document).paths)).map(([path, item]) => {
    const post = record(record(item).post);
    const id = post.operationId;
    const kind = post["x-wellkin-kind"];
    if (typeof id !== "string" || typeof kind !== "string") {
      throw new Error(`Not a capability route: ${path}`);
    }
    const okEnvelope = jsonSchemaOf(record(record(post.responses)["2XX"]).content);
    return {
      id,
      path,
      kind,
      description: typeof post.description === "string" ? post.description : undefined,
      input: jsonSchemaOf(record(post.requestBody).content),
      output: record(okEnvelope.properties).value,
    };
  });
}

function jsonSchemaOf(content: unknown): JsonSchema {
  return record(record(record(content)["application/json"]).schema);
}

function record(value: unknown): JsonSchema {
  return isSchema(value) ? value : {};
}
