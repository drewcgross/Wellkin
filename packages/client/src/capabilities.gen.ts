// Generated from the OpenAPI document by `pnpm api:update`. Never edit by hand (ADR 0003).
// A capability change that alters this file fails `pnpm check` until it is regenerated.

export type Failure = {
  ok: false;
  error: {
    code: "invalid_input" | "unauthenticated" | "forbidden" | "not_found" | "conflict" | "rule_violation" | "unavailable" | "internal";
    message: string;
    details?: unknown;
  };
};

export interface Capabilities {
  /** Get the user's preferences: the unit system they see and enter measures in, and their IANA timezone, which sets their day boundaries. */
  "core.prefs.get": {
    input: Record<string, never>;
    output: {
      unitSystem: "metric" | "imperial";
      timeZone: string;
    };
  };
}

export const capabilityRoutes = {
  "core.prefs.get": {
    path: "/api/capabilities/core/prefs/get",
    kind: "query",
  },
} as const;
