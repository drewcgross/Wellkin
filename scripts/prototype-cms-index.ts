// PROTOTYPE (CMS, throwaway): indexes where each UI text key is used in source, so the CMS can
// say where a string appears, even text that is not always on screen (toasts, dialogs, errors,
// screen-reader text). Writes apps/web/src/prototype-cms/usage-index.json.
//
// Heuristic, not a parser: it looks at the source around each literal key. Keys built at runtime
// (`modules.biometrics.measure.${id}`) are not found; the CMS lists them as "built at runtime".
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const DIRS = ["packages/core/src/web", "modules", "apps/web/src"];
const OUT = join(ROOT, "apps/web/src/prototype-cms/usage-index.json");

type Surface = "page" | "toast" | "dialog" | "validation" | "spoken";

interface Use {
  file: string;
  line: number;
  surface: Surface;
  component: string;
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === "node_modules" || name === "prototype-cms") return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    if (!/\.tsx?$/.test(name)) return [];
    if (/(\.stories|\.test|messages)\.tsx?$/.test(name)) return [];
    return [path];
  });
}

const VALIDATION =
  /(enter[A-Z]|TooLong|tooMany|Required|inFuture|inPast|outside|invalid|tooSmall|tooBig|NotAbove|ruleViolation|alreadyActive)/;

function surfaceOf(key: string, before: string, file: string): Surface {
  if (/toast\.(success|error)\(\s*[\s\S]{0,40}$/.test(before) || /toast/.test(file)) return "toast";
  if (
    /aria-label=\{?[^}]{0,60}$/.test(before) ||
    /(Spoken|region|skipToMain|navigation)$/.test(key)
  )
    return "spoken";
  if (/field-errors|FieldErrorMessages/.test(file + before.slice(-300)) || VALIDATION.test(key))
    return "validation";
  if (/(title|description|confirmLabel)\s*[:=]\s*\{*\s*(key:\s*)?$/.test(before.slice(-60))) {
    if (/ConfirmDialog/.test(before.slice(-600)) || /(Title|Description|Confirm)$/.test(key))
      return "dialog";
  }
  return "page";
}

function componentOf(source: string, index: number): string {
  const head = source.slice(0, index);
  const fns = [...head.matchAll(/(?:function|const)\s+([A-Z][A-Za-z0-9]+)/g)];
  return fns.at(-1)?.[1] ?? "(module scope)";
}

const index: Record<string, Use[]> = {};
for (const dir of DIRS) {
  for (const path of walk(join(ROOT, dir))) {
    const source = readFileSync(path, "utf8");
    const file = relative(ROOT, path).replaceAll("\\", "/");
    for (const match of source.matchAll(/["'`]((?:core|modules)\.[A-Za-z0-9.-]+)["'`]/g)) {
      const key = match[1] as string;
      const at = match.index ?? 0;
      const use: Use = {
        file,
        line: source.slice(0, at).split("\n").length,
        surface: surfaceOf(key, source.slice(Math.max(0, at - 1200), at), file),
        component: componentOf(source, at),
      };
      (index[key] ??= []).push(use);
    }
  }
}

writeFileSync(OUT, `${JSON.stringify(index, null, 2)}\n`);
console.log(`prototype-cms: indexed ${Object.keys(index).length} keys -> ${relative(ROOT, OUT)}`);
