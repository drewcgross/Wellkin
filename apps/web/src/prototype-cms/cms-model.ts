// PROTOTYPE (CMS, throwaway): the catalogue as a CMS sees it. Every key in the app's bundled
// catalogue, with its owner, its ICU arguments, and where (and on what surface) the source uses
// it, from `usage-index.json` (`node scripts/prototype-cms-index.ts`).
import { createTextRenderer } from "@wellkin/core";
import { appCatalogue, webModules } from "../../modules.ts";
import usageIndex from "./usage-index.json";

export type Surface = "page" | "toast" | "dialog" | "validation" | "spoken" | "runtime";

export interface Use {
  file: string;
  line: number;
  surface: Exclude<Surface, "runtime">;
  component: string;
}

export interface Arg {
  name: string;
  plural: boolean;
}

export interface Entry {
  key: string;
  /** `core` or a module id. */
  owner: string;
  /** The key's first segment after the owner prefix: `settings`, `checkIns`, `toast`. */
  group: string;
  english: string;
  args: Arg[];
  uses: Use[];
  /** The strongest surface any use puts it on; `runtime` when the key is built at runtime. */
  surface: Surface;
}

export const SURFACES: Record<Surface, { label: string; when: string; hidden: boolean }> = {
  page: { label: "On the page", when: "Shown while you are on the screen", hidden: false },
  toast: { label: "Toast", when: "After a save, or when one fails", hidden: true },
  dialog: { label: "Dialog", when: "Before something is removed or closed", hidden: true },
  validation: { label: "Field error", when: "When an entry is wrong", hidden: true },
  spoken: { label: "Read aloud", when: "Only screen readers hear it", hidden: true },
  runtime: {
    label: "Built at runtime",
    when: "Key assembled in code (e.g. a measurement's name by id)",
    hidden: false,
  },
};

const SURFACE_RANK: Surface[] = ["toast", "dialog", "validation", "spoken", "page"];

export const OWNERS: { id: string; label: string }[] = [
  { id: "core", label: "Core (frame, settings, shared)" },
  ...webModules.map((module) => ({
    id: module.id,
    label: appCatalogue[`modules.${module.id}.name`] ?? module.id,
  })),
];

function ownerOf(key: string): { owner: string; rest: string } {
  const [first, second, ...rest] = key.split(".");
  if (first === "core") return { owner: "core", rest: [second, ...rest].join(".") };
  return { owner: second ?? "?", rest: rest.join(".") };
}

export function argsOf(message: string): Arg[] {
  const args = new Map<string, Arg>();
  for (const match of message.matchAll(/\{\s*([A-Za-z_]\w*)\s*(?:\}|,\s*(\w+))/g)) {
    const name = match[1] as string;
    if (!args.has(name)) args.set(name, { name, plural: match[2] === "plural" });
  }
  return [...args.values()];
}

const uses = usageIndex as Record<string, Use[]>;

export const ENTRIES: Entry[] = Object.entries(appCatalogue).map(([key, english]) => {
  const { owner, rest } = ownerOf(key);
  const keyUses = uses[key] ?? [];
  const surface =
    keyUses.length === 0
      ? "runtime"
      : (SURFACE_RANK.find((s) => keyUses.some((use) => use.surface === s)) ?? "page");
  return {
    key,
    owner,
    group: rest.split(".")[0] ?? "",
    english,
    args: argsOf(english),
    uses: keyUses,
    surface,
  };
});

export const ENTRY_BY_KEY = new Map(ENTRIES.map((entry) => [entry.key, entry]));

/** Sample values to preview a message with: plurals at 1 and at 3, strings as their name. */
export function sampleValues(args: Arg[], count: 1 | 3 = 3): Record<string, unknown> {
  return Object.fromEntries(args.map(({ name, plural }) => [name, plural ? count : `‹${name}›`]));
}

export type Check =
  | { ok: true; preview: string; previewOne: string | null; dropped: string[] }
  | { ok: false; problem: string };

/** Whether `draft` can stand in for the bundled message: valid ICU, no arguments it isn't given. */
export function checkDraft(entry: Entry, draft: string): Check {
  const known = new Set(entry.args.map((arg) => arg.name));
  const draftArgs = argsOf(draft);
  const unknown = draftArgs.filter((arg) => !known.has(arg.name)).map((arg) => arg.name);
  if (unknown.length > 0) {
    return {
      ok: false,
      problem: `Uses {${unknown.join("}, {")}}, which this text is never given. Available: ${
        entry.args.map((arg) => `{${arg.name}}`).join(", ") || "none"
      }`,
    };
  }
  try {
    const render = createTextRenderer({ bundled: { draft } });
    const hasPlural = entry.args.some((arg) => arg.plural);
    return {
      ok: true,
      preview: render({ key: "draft", values: sampleValues(entry.args, 3) }),
      previewOne: hasPlural ? render({ key: "draft", values: sampleValues(entry.args, 1) }) : null,
      dropped: entry.args
        .filter((arg) => !draftArgs.some((d) => d.name === arg.name))
        .map((a) => a.name),
    };
  } catch (error) {
    return { ok: false, problem: `Not valid ICU: ${(error as Error).message}` };
  }
}
