// Public entrypoint (@wellkin/content/seed): dev-only, for the dev seed's sample content
// versions. Never imported by production code.
export type { SeedVersion } from "./src/seed/write-versions.ts";
export { writeSeedVersions } from "./src/seed/write-versions.ts";
export { VersionState } from "./src/version-terms.ts";
