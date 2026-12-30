// Builds a dist for @wellkin/core/web, which the repo ships as TS source only.
// design-sync bundles a built entry plus its .d.ts tree; this makes both, in
// packages/core/dist/ (gitignored): web.js (ESM, every dependency left as an
// import, which the converter then bundles) and web.d.ts with the src/ tree.
// Run from the repo root: node .design-sync/build-dist.mjs
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const core = join(root, "packages/core");
const dist = join(core, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

// esbuild is the converter's own dependency, staged in .ds-sync/.
const esbuild = createRequire(join(root, ".ds-sync/package.json"))("esbuild");
// web.ts plus the two text helpers a host needs to supply UI text (TextProvider's render):
// @wellkin/core's root exports them, but the root barrel also drags in zod/schemas.
const TEXT_EXPORTS = [
  'export { coreCatalogue } from "./src/text/core-catalogue.ts";',
  'export { createTextRenderer } from "./src/text/translator.ts";',
];
// Runs before any component renders, so the canvas's older React gets Context.Provider (#321).
const canvasCompat = readFileSync(join(import.meta.dirname, "canvas-compat.js"), "utf8");
await esbuild.build({
  banner: { js: canvasCompat },
  stdin: {
    contents: ['export * from "./web.ts";', ...TEXT_EXPORTS].join("\n"),
    resolveDir: core,
    loader: "ts",
  },
  outfile: join(dist, "web.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  jsx: "automatic",
  packages: "external",
  logLevel: "warning",
});

// Declarations: the repo's TypeScript 6 compiler (TS 7 has no declaration API docgen needs).
const tsconfig = join(dist, "tsconfig.dts.json");
writeFileSync(
  tsconfig,
  JSON.stringify({
    extends: "../../../tsconfig.json",
    compilerOptions: {
      noEmit: false,
      declaration: true,
      emitDeclarationOnly: true,
      rootDir: "..",
      outDir: ".",
      noUnusedLocals: false,
      noUnusedParameters: false,
    },
    files: ["../web.ts", "../src/text/core-catalogue.ts", "../src/text/translator.ts"],
    include: [],
  }),
);
try {
  execFileSync(
    process.execPath,
    [join(root, "node_modules/@typescript/typescript6/bin/tsc6"), "-p", tsconfig],
    {
      stdio: "inherit",
    },
  );
} catch {
  console.error("tsc6 reported errors; declarations were still emitted where possible");
}
rmSync(tsconfig);
appendFileSync(join(dist, "web.d.ts"), `\n${TEXT_EXPORTS.join("\n")}\n`);

writeFileSync(
  join(dist, "package.json"),
  JSON.stringify(
    {
      name: "@wellkin/core-web",
      version: "0.0.0",
      type: "module",
      module: "web.js",
      types: "web.d.ts",
    },
    null,
    2,
  ),
);
// The sync gives every text-size style the first font stack it reads, which would be Tailwind's
// default serif. This stylesheet loads before the compiled CSS, so the body font comes first. It
// holds every --wk-* token, because the synced README's token index lists only what is here.
const theme = readFileSync(join(core, "theme.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const base = theme.match(/:root,\s*\.surface-page\s*\{([^}]*)\}/)?.[1] ?? "";
const declarations = base.match(/--wk-[\w-]+:[^;]+;/g) ?? [];
const FONTS = ["--wk-font-body:", "--wk-font-heading:"];
const fontTokens = FONTS.map((name) => declarations.find((d) => d.startsWith(name)));
if (fontTokens.includes(undefined)) {
  throw new Error(
    "packages/core/theme.css: no body or heading font in the :root, .surface-page rule",
  );
}
const themeTokens = [...fontTokens, ...declarations.filter((d) => !fontTokens.includes(d))];
const tokens = join(dist, "tokens");
mkdirSync(tokens);
writeFileSync(join(tokens, "theme.css"), `:root {\n  ${themeTokens.join("\n  ")}\n}\n`);
writeFileSync(
  join(tokens, "package.json"),
  JSON.stringify({ name: "@wellkin/core-web-tokens", version: "0.0.0" }, null, 2),
);
console.log("built packages/core/dist (web.js, web.d.ts)");
