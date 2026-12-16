import {
  type Capability,
  CapabilityScope,
  type Principal,
  PrincipalKind,
  type Subject,
} from "./capability.ts";

export type Decision = { allowed: true } | { allowed: false; reason: string };

/** What the dispatcher read about the principal from authoritative state, for this invocation. */
export interface Standing {
  /** The principal is a user holding an administrator grant (ADR 0008). */
  administrator: boolean;
}

/**
 * The one authorization hook, run by the dispatcher before every handler; modules contain
 * no auth code. v1 policy (issue #21): a user acts only on itself, system and seed act on
 * anything, agents are denied, and global scope is denied to users, except that an administrator
 * may use a global capability that needs one.
 */
export function authorize(
  principal: Principal,
  subject: Subject,
  capability: Pick<Capability, "scope" | "requiresAdministrator">,
  standing: Standing,
): Decision {
  if (subject.kind !== capability.scope) {
    return {
      allowed: false,
      reason: `subject ${subject.kind} does not match scope ${capability.scope}`,
    };
  }
  if (principal.kind === PrincipalKind.Agent) {
    return { allowed: false, reason: "agents are not authorized in v1" };
  }
  if (principal.kind === PrincipalKind.System || principal.kind === PrincipalKind.Seed) {
    return { allowed: true };
  }
  // Global only, so a grant never reaches a user's data, whatever a capability declares.
  if (capability.requiresAdministrator && subject.kind === CapabilityScope.Global) {
    return standing.administrator
      ? { allowed: true }
      : { allowed: false, reason: "the capability needs an administrator" };
  }
  if (subject.kind === CapabilityScope.Global) {
    return { allowed: false, reason: "global scope is denied to user principals" };
  }
  return subject.userId === principal.id
    ? { allowed: true }
    : { allowed: false, reason: "a user principal may act only on itself" };
}
