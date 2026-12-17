// What `pnpm shoot` was asked to screenshot, parsed from its command line. See shoot.ts.
import { join } from "node:path";
import { parseArgs } from "node:util";
import { PersonaKey, personas } from "@wellkin/dev-seed";

export interface ShootArgs {
  /** App paths, each with a leading slash and its query. */
  routes: string[];
  /** Storybook story ids, as in `iframe.html?id=`. */
  stories: string[];
  persona: PersonaKey;
  widths: number[];
  /** The instant personas are seeded relative to; null for now. */
  anchor: Date | null;
  out: string;
}

// Storybook's id: the kebab-cased title, `--`, the kebab-cased story name.
const STORY_ID = /^[a-z0-9-]+--[a-z0-9-]+$/;

function isPersonaKey(value: string): value is PersonaKey {
  return personas.some((persona) => persona.key === value);
}

function normaliseRoute(route: string): string {
  if (/^[a-z]:[\\/]/i.test(route)) {
    throw new Error(
      `Route "${route}" is a file path: drop the leading slash (biometrics, not /biometrics)`,
    );
  }
  return route.startsWith("/") ? route : `/${route}`;
}

function storyId(id: string): string {
  if (!STORY_ID.test(id)) {
    throw new Error(
      `"${id}" is not a story id; use the id from Storybook's URL, e.g. account-avatar-dialog--initials`,
    );
  }
  return id;
}

function width(value: string): number {
  const px = Number(value);
  if (!Number.isInteger(px) || px <= 0) throw new Error(`Invalid --width "${value}"`);
  return px;
}

export function parseShootArgs(argv: readonly string[]): ShootArgs {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      story: { type: "string", multiple: true, default: [] },
      persona: { type: "string", default: PersonaKey.LongHistory },
      width: { type: "string", multiple: true, default: ["1440", "390"] },
      anchor: { type: "string" },
      out: { type: "string", default: join("test-results", "shots") },
    },
  });
  if (positionals.length === 0 && values.story.length === 0) {
    throw new Error("Name at least one route or --story, e.g. pnpm shoot biometrics");
  }
  const persona = values.persona;
  if (!isPersonaKey(persona)) {
    const keys = personas.map((each) => each.key).join(", ");
    throw new Error(`Unknown persona "${persona}"; expected one of: ${keys}`);
  }
  const anchor = values.anchor === undefined ? null : new Date(values.anchor);
  if (anchor && Number.isNaN(anchor.getTime())) {
    throw new Error(`Invalid --anchor "${values.anchor}"`);
  }
  return {
    routes: positionals.map(normaliseRoute),
    stories: values.story.map(storyId),
    persona,
    widths: values.width.map(width),
    anchor,
    out: values.out,
  };
}
