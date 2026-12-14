import { parseArgs } from "node:util";
import { type PersonaKey, personas } from "./personas.ts";
import type { SeedOptions } from "./seed.ts";

const KEYS: readonly string[] = personas.map((persona) => persona.key);

function isPersonaKey(value: string): value is PersonaKey {
  return KEYS.includes(value);
}

/** `db:seed [--persona <key>]… [--anchor <ISO instant>]`; the anchor defaults to `now`. */
export function parseSeedArgs(args: readonly string[], now: Date): SeedOptions {
  const { values } = parseArgs({
    args: [...args],
    options: {
      persona: { type: "string", multiple: true },
      anchor: { type: "string" },
    },
  });
  const anchor = values.anchor === undefined ? now : new Date(values.anchor);
  if (Number.isNaN(anchor.getTime())) throw new Error(`Invalid --anchor "${values.anchor}"`);
  if (values.persona === undefined) return { anchor };
  const keys = values.persona.map((key) => {
    if (!isPersonaKey(key)) {
      throw new Error(`Unknown persona "${key}"; expected one of: ${KEYS.join(", ")}`);
    }
    return key;
  });
  return { anchor, personas: keys };
}
