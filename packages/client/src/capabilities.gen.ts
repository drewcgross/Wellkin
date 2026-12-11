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
      version: number;
    };
  };
  /** Change the user's preferences: the unit system they see and enter measures in (stored readings are never converted) and their IANA timezone, which sets their day boundaries. Fails with conflict if expectedVersion is not the current version. */
  "core.prefs.update": {
    input: {
      unitSystem: "metric" | "imperial";
      timeZone: string;
      expectedVersion: number;
    };
    output: {
      unitSystem: "metric" | "imperial";
      timeZone: string;
      version: number;
    };
  };
  /** Get the user's profile: the display name they chose, used to greet and address them. */
  "core.user.get": {
    input: Record<string, never>;
    output: {
      displayName: string;
    };
  };
  /** List the body measures Wellkin tracks (weight, body fat, waist), in catalogue order: for each, its id, the UI text key of its name, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, and the smallest y-axis span a chart of it shows. Values are in the canonical unit. */
  "modules.biometrics.listMeasures": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        nameKey: string;
        dimension: "mass" | "length" | "percent";
        canonicalUnit: string;
        precision: {
          [key: string]: number;
        };
        limits: {
          min: {
            value: number;
            unit: string;
          };
          max: {
            value: number;
            unit: string;
          };
        };
        minChartSpan: {
          value: number;
          unit: string;
        };
      }[];
    };
  };
}

export const capabilityRoutes = {
  "core.prefs.get": {
    path: "/api/capabilities/core/prefs/get",
    kind: "query",
  },
  "core.prefs.update": {
    path: "/api/capabilities/core/prefs/update",
    kind: "command",
  },
  "core.user.get": {
    path: "/api/capabilities/core/user/get",
    kind: "query",
  },
  "modules.biometrics.listMeasures": {
    path: "/api/capabilities/modules/biometrics/listMeasures",
    kind: "query",
  },
} as const;
