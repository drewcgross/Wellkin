// Identity rules shared by both halves of the module contract (spec #21): a module's server and
// web manifests carry the same id and kind, and each composition root registers it once.

/** Kebab-case; frozen once the module has stored data, because it names the module's schema. */
export const MODULE_ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/**
 * A wellness module holds users' wellness data; a system module, such as content management,
 * holds none and contributes administration tools instead (ADR 0009).
 */
export const ModuleKind = { Wellness: "wellness", System: "system" } as const;
export type ModuleKind = (typeof ModuleKind)[keyof typeof ModuleKind];

/** What a module is known by: its id and, for a system module, its kind. */
export interface ModuleIdentity {
  id: string;
  /** Defaults to wellness. */
  kind?: ModuleKind | undefined;
}

// Per kind: the prefix of its owner id (capability ids and message keys) and of its schema.
const NAMESPACE = {
  [ModuleKind.Wellness]: { owner: "modules", schema: "mod" },
  [ModuleKind.System]: { owner: "system", schema: "sys" },
} as const;

const kindOf = ({ kind }: ModuleIdentity): ModuleKind => kind ?? ModuleKind.Wellness;

/**
 * The module as a content owner, and the prefix of its capability ids and message keys:
 * `modules.<id>` for a wellness module, `system.<id>` for a system module.
 */
export function ownerOf(module: ModuleIdentity): string {
  return `${NAMESPACE[kindOf(module)].owner}.${module.id}`;
}

/** The Postgres schema a module owns: `mod_<id>`, or `sys_<id>` for a system module. */
export function moduleSchema(moduleId: string, kind: ModuleKind = ModuleKind.Wellness): string {
  return `${NAMESPACE[kind].schema}_${moduleId}`;
}

/** Where the module's pages live: `/<id>`, or `/system/<id>` for a system module. */
export function urlPrefixOf(module: ModuleIdentity): string {
  return kindOf(module) === ModuleKind.System ? `/system/${module.id}` : `/${module.id}`;
}

/**
 * `modules.biometrics.listMeasures` → `mod_biometrics`, `system.content.listOwners` →
 * `sys_content`; a capability outside a module has none.
 */
export function moduleSchemaOf(capabilityId: string): string | undefined {
  const [prefix, moduleId] = capabilityId.split(".");
  if (!moduleId) return undefined;
  const kind = Object.values(ModuleKind).find((k) => NAMESPACE[k].owner === prefix);
  return kind ? moduleSchema(moduleId, kind) : undefined;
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
