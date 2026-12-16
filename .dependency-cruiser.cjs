// Import boundaries from the wellness module contract (issue #6) and ADR 0006 (package entrypoints):
// a package's root files are its public entrypoints; everything under src/ is internal.
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-reaching-into-internals",
      comment: "Import another package only through its public entrypoints, never its src/.",
      severity: "error",
      from: { path: "^(apps|packages|modules)/([^/]+)/" },
      to: { path: "^(apps|packages|modules)/([^/]+)/src/", pathNot: "^$1/$2/" },
    },
    {
      name: "no-module-to-module",
      comment:
        "Modules (wellness and system) never import each other; discover via the registry, call via ctx.invoke.",
      severity: "error",
      from: { path: "^modules/([^/]+)/" },
      to: { path: "^modules/", pathNot: "^modules/$1/" },
    },
    {
      name: "modules-import-only-core-entrypoints",
      comment:
        "Wellness modules import only core's public entrypoints and the generated client (core's typed API), never an app.",
      severity: "error",
      from: { path: "^modules/" },
      to: {
        path: "^(apps|packages)/",
        pathNot: "^packages/(core/(index|server|testing|web)\\.ts|client/index\\.ts)$",
      },
    },
    {
      name: "core-does-not-import-modules",
      comment:
        "Core and shared packages never import modules; only apps/ (composition roots) may, and dev-seed through seed entries (below).",
      severity: "error",
      from: { path: "^packages/", pathNot: "^packages/dev-seed/" },
      to: { path: "^modules/" },
    },
    {
      name: "web-does-not-import-server",
      comment:
        "Code that runs in the browser (the SPA, every /web entrypoint, stories, their MSW fixtures and Storybook) never imports server code (ADR 0003), so no secret can reach the bundle and nothing Node-only breaks it. Server code is a /server entrypoint (seed/server included: seed-server.ts and the src/seed/write-*.ts writers behind it), src/server/, and the seed entries that need Node (listed by name: core's, for runSeed and uuidV5, and Content's, whose writer uses uuidV5).",
      severity: "error",
      from: {
        path: "^(\\.storybook/|apps/web/|(apps|packages|modules)/[^/]+/(web\\.tsx?$|src/web/))|\\.(stories|fixtures)\\.tsx?$",
      },
      to: {
        path: [
          "^(apps/server/|(apps|packages|modules)/[^/]+/((seed-)?server\\.ts$|src/server/|src/seed/write-[^/]+\\.ts$))",
          // Node-only seed entries, and core's seed run behind its entry.
          "^(packages/core/seed\\.ts|packages/core/src/seed/|modules/content/seed\\.ts)",
        ],
      },
    },
    {
      name: "module-web-defines-no-styles",
      comment:
        "Module /web packages style with core's token utilities only and never define colours (spec #21); a stylesheet is where they would.",
      severity: "error",
      from: { path: "^modules/[^/]+/(web\\.tsx?$|src/web/)" },
      to: { path: "\\.css$" },
    },
    {
      name: "dev-seed-uses-seed-entries-only",
      comment:
        "The dev-seed package may import modules only through their seed entrypoints (seed and seed/server).",
      severity: "error",
      from: { path: "^packages/dev-seed/" },
      to: { path: "^modules/", pathNot: "^modules/[^/]+/seed(-server)?\\.ts$" },
    },
    {
      name: "only-dev-tools-calls-dev-api",
      comment:
        "Only dev-tools calls /api/dev (spec #21): the dev API contract is importable by dev-tools and core alone.",
      severity: "error",
      from: { pathNot: "^packages/(dev-tools|core)/" },
      to: { path: "^packages/core/(dev\\.ts$|src/dev/)" },
    },
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    includeOnly: "^(apps|packages|modules)/",
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)(node_modules|dist|coverage)/" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
