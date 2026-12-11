import type { Capability } from "./capability.ts";

/** Every capability the running app offers, assembled once at startup. */
export interface CapabilityRegistry {
  get(id: string): Capability | undefined;
  list(): readonly Capability[];
}

/** Throws on a duplicate id, so a clash fails at startup rather than shadowing a capability. */
export function createRegistry(capabilities: readonly Capability[]): CapabilityRegistry {
  const byId = new Map<string, Capability>();
  for (const capability of capabilities) {
    if (byId.has(capability.id)) {
      throw new Error(`Duplicate capability id: ${capability.id}`);
    }
    byId.set(capability.id, capability);
  }
  const all = [...byId.values()];
  return { get: (id) => byId.get(id), list: () => all };
}
