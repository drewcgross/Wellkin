// Apart from capability.ts so persistence (the administrator grant's principal) can use it
// without depending on the capability contract.
export const PrincipalKind = {
  User: "user",
  Agent: "agent",
  System: "system",
  Seed: "seed",
} as const;
export type PrincipalKind = (typeof PrincipalKind)[keyof typeof PrincipalKind];

/** Whoever is acting. Separate from the subject whose data is acted on. */
export interface Principal {
  kind: PrincipalKind;
  id: string;
}
