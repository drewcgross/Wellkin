// Capabilities invoked straight on a worker's API, as a persona: for putting state back after a
// journey (restore.ts) and for arranging what a journey starts from, without the page.
import { type Capabilities, createClient } from "@wellkin/client";
import { type PersonaKey, personaUserId } from "@wellkin/dev-seed";

export type Invoke = <Id extends keyof Capabilities>(
  id: Id,
  input: Capabilities[Id]["input"],
) => Promise<Capabilities[Id]["output"]>;

/**
 * Invokes capabilities as `persona` on the worker's API at `api`; a failure throws, failing the
 * test that invoked it.
 */
export function invokerAs(persona: PersonaKey, api: string): Invoke {
  const client = createClient({
    // The client posts to a path; the worker's API is on its own port.
    fetch: (path, init) => fetch(typeof path === "string" ? new URL(path, api) : path, init),
    devUserStorage: { getItem: () => personaUserId(persona) },
  });
  return async (id, input) => {
    const result = await client.invoke(id, input);
    if (!result.ok) throw new Error(`${id} failed: ${result.error.message}`);
    return result.value;
  };
}
