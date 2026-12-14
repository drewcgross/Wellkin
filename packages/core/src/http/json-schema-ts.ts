/**
 * Renders the JSON Schema subset that Zod emits into OpenAPI as a TypeScript type. Anything
 * outside the subset fails loudly, so a schema change never silently weakens the client's types.
 */
export type JsonSchema = { readonly [keyword: string]: unknown };

// Keywords that constrain values but do not change the TypeScript type.
const ANNOTATIONS = new Set([
  "$schema",
  "title",
  "description",
  "examples",
  "default",
  "deprecated",
  "readOnly",
  "writeOnly",
  "format",
  "pattern",
  "minLength",
  "maxLength",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minItems",
  "maxItems",
  "uniqueItems",
  "minProperties",
  "maxProperties",
  "contentEncoding",
  "contentMediaType",
]);

const STRUCTURAL = new Set([
  "type",
  "enum",
  "const",
  "anyOf",
  "oneOf",
  "allOf",
  "$ref",
  "properties",
  "required",
  "additionalProperties",
  "items",
]);

const REF_PREFIX = "#/components/schemas/";
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const INDENT = "  ";

/** `#/components/schemas/Quantity` → `Quantity`; other references are unsupported. */
export function refName(ref: string): string {
  const name = ref.startsWith(REF_PREFIX) ? ref.slice(REF_PREFIX.length) : "";
  if (!IDENTIFIER.test(name)) throw new Error(`Unsupported schema reference: ${ref}`);
  return name;
}

/** The TypeScript type of a schema; `depth` is the indentation level of the line it starts on. */
export function typeOf(schema: unknown, depth = 0): string {
  if (schema === true) return "unknown";
  if (!isSchema(schema)) throw new Error(`Unsupported schema: ${JSON.stringify(schema)}`);
  for (const keyword of Object.keys(schema)) {
    if (!STRUCTURAL.has(keyword) && !ANNOTATIONS.has(keyword) && !keyword.startsWith("x-")) {
      throw new Error(`Unsupported schema keyword: ${keyword}`);
    }
  }

  if (typeof schema.$ref === "string") return refName(schema.$ref);
  if ("const" in schema) return JSON.stringify(schema.const);
  if (Array.isArray(schema.enum))
    return schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  if (Array.isArray(schema.anyOf)) return union(schema.anyOf, depth);
  if (Array.isArray(schema.oneOf)) return union(schema.oneOf, depth);
  if (Array.isArray(schema.allOf)) {
    return schema.allOf.map((member) => typeOf(member, depth)).join(" & ");
  }
  if (Array.isArray(schema.type)) {
    return schema.type.map((type) => typeOf({ ...schema, type }, depth)).join(" | ");
  }

  switch (schema.type) {
    case undefined:
      return "unknown";
    case "string":
    case "boolean":
    case "null":
      return schema.type;
    case "number":
    case "integer":
      return "number";
    case "array":
      return `${wrap(typeOf(schema.items ?? true, depth))}[]`;
    case "object":
      return objectType(schema, depth);
    default:
      throw new Error(`Unsupported schema type: ${JSON.stringify(schema.type)}`);
  }
}

function union(members: unknown[], depth: number): string {
  return members.map((member) => wrap(typeOf(member, depth))).join(" | ");
}

function objectType(schema: JsonSchema, depth: number): string {
  const properties = isSchema(schema.properties) ? schema.properties : {};
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  const inner = INDENT.repeat(depth + 1);
  const lines = Object.entries(properties).map(([key, property]) => {
    const name = IDENTIFIER.test(key) ? key : JSON.stringify(key);
    const optional = required.has(key) ? "" : "?";
    return `${inner}${name}${optional}: ${typeOf(property, depth + 1)};`;
  });
  const extra = schema.additionalProperties;
  if (extra !== undefined && extra !== false) {
    lines.push(`${inner}[key: string]: ${typeOf(extra, depth + 1)};`);
  }
  if (lines.length === 0) return "Record<string, never>";
  return `{\n${lines.join("\n")}\n${INDENT.repeat(depth)}}`;
}

/** Parenthesises a union or intersection so it can sit inside another type. */
function wrap(type: string): string {
  let nesting = 0;
  let quoted = false;
  for (let index = 0; index < type.length; index++) {
    const char = type[index];
    // String literals come from JSON.stringify, so a quote is escaped exactly when preceded by `\`.
    if (char === '"' && type[index - 1] !== "\\") quoted = !quoted;
    else if (quoted) continue;
    else if (char === "{" || char === "(" || char === "<") nesting++;
    else if (char === "}" || char === ")" || char === ">") nesting--;
    else if (nesting === 0 && (char === "|" || char === "&") && type[index - 1] === " ") {
      return `(${type})`;
    }
  }
  return type;
}

export function isSchema(value: unknown): value is JsonSchema {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
