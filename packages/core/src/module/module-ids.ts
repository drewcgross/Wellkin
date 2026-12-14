// Identity rules shared by both halves of the wellness module contract (spec #21): a module's
// server and web manifests carry the same id, and each composition root registers it once.

/** Kebab-case; frozen once the module has stored data, because it names the module's schema. */
export const MODULE_ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

const MODULE_CAPABILITY_PREFIX = "modules.";

/** The Postgres schema a module owns: `mod_<id>`. */
export function moduleSchema(moduleId: string): string {
  return `mod_${moduleId}`;
}

/** `modules.biometrics.listMeasures` → `mod_biometrics`; a capability outside a module has none. */
export function moduleSchemaOf(capabilityId: string): string | undefined {
  if (!capabilityId.startsWith(MODULE_CAPABILITY_PREFIX)) return undefined;
  const moduleId = capabilityId.slice(MODULE_CAPABILITY_PREFIX.length).split(".")[0];
  return moduleId ? moduleSchema(moduleId) : undefined;
}

/**
 * Throws unless every module is registered once on each side and both sides register the same
 * modules. Composition roots call it at startup, so a half-registered module never runs.
 */
export function assertModuleIds(
  server: readonly { id: string }[],
  web: readonly { id: string }[],
): void {
  const serverIds = uniqueIds(server, "server");
  const webIds = uniqueIds(web, "web");
  for (const id of serverIds) {
    if (!webIds.has(id)) throw new Error(`Module ${id} has a server manifest but no web manifest`);
  }
  for (const id of webIds) {
    if (!serverIds.has(id))
      throw new Error(`Module ${id} has a web manifest but no server manifest`);
  }
}

/** Throws on an id registered twice on one side. */
export function uniqueIds(modules: readonly { id: string }[], side: "server" | "web"): Set<string> {
  const ids = new Set<string>();
  for (const { id } of modules) {
    if (ids.has(id)) throw new Error(`Duplicate ${side} module id: ${id}`);
    ids.add(id);
  }
  return ids;
}
