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
  /** List every metric the user's wellness modules offer: a numeric series (e.g. weight) with its display name, dimension, canonical unit, display precision, kind, and the id of the capability that returns its values (`{metricId, from, to}` → `[{takenAt, value}]`). */
  "core.metrics.list": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        name: string;
        dimension: "mass" | "length" | "percent";
        canonicalUnit: string;
        precision: {
          [key: string]: number;
        };
        kind: "level" | "quantity";
        values: string;
      }[];
    };
  };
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
  /** Get the user's profile: their id, and the display name they chose, used to greet and address them. */
  "core.user.get": {
    input: Record<string, never>;
    output: {
      id: string;
      displayName: string;
    };
  };
  /** Delete one of the user's readings. It disappears from every list, chart and metric; there is no undo. Fails with conflict if expectedVersion is not the reading's current version, and with not_found if there is no such reading or it was already deleted. */
  "modules.biometrics.deleteReading": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      version: number;
    };
  };
  /** Change one of the user's readings: any of its value (in any unit of the measure's dimension), the instant it was taken and its note. Fields left out keep their value; the measure cannot change. Fails with conflict if expectedVersion is not the reading's current version, with not_found if there is no such reading, and with rule_violation, naming each field, for a changed value outside the measure's plausible range, a time more than 5 minutes in the future or a note longer than 500 characters. Limits are checked only when the value changes, so the note and time of a reading outside limits set later can still be edited. */
  "modules.biometrics.editReading": {
    input: {
      id: string;
      value?: {
        value: number;
        unit: string;
      };
      takenAt?: string;
      note?: string | null;
      expectedVersion: number;
    };
    output: {
      id: string;
      measure: string;
      value: {
        value: number;
        unit: string;
      };
      takenAt: string;
      note: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Get one of the user's readings by id, with its value in the measure's canonical unit and the version to pass back as `expectedVersion` when editing or deleting it. Fails with not_found if there is no such reading or it was deleted. */
  "modules.biometrics.getReading": {
    input: {
      id: string;
    };
    output: {
      id: string;
      measure: string;
      value: {
        value: number;
        unit: string;
      };
      takenAt: string;
      note: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** List the body measures Wellkin tracks (weight, body fat, waist), in catalogue order: for each, its id, the UI text key of its name, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, and the smallest y-axis span a chart of it shows. Values are in the canonical unit. */
  "modules.biometrics.listMeasures": {
    input: Record<string, never>;
    output: {
      items: {
        id: "weight" | "body-fat" | "waist";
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
  /** List the user's readings of one measure, newest first (by when taken, then id), optionally only those taken from `from` (inclusive) to `to` (exclusive). Values are in the measure's canonical unit. Deleted readings are excluded. Paged: pass `nextCursor` back as `cursor`; `limit: 1` gives the latest reading. */
  "modules.biometrics.listReadings": {
    input: {
      measure: "weight" | "body-fat" | "waist";
      from?: string;
      to?: string;
      cursor?: string;
      limit?: number;
    };
    output: {
      items: {
        id: string;
        measure: string;
        value: {
          value: number;
          unit: string;
        };
        takenAt: string;
        note: string | null;
        version: number;
        createdAt: string;
        updatedAt: string;
      }[];
      nextCursor: string | null;
    };
  };
  /** Record a reading of one of the user's measures: a value in any unit of the measure's dimension, the instant it was taken and an optional note. Idempotent on the caller-made id: a retry with the same input returns the stored reading (outcome `replayed`), different input under the same id fails with conflict. Fails with rule_violation, naming each field, when the value is outside the measure's plausible range, the time is more than 5 minutes in the future, or the trimmed note is longer than 500 characters. */
  "modules.biometrics.logReading": {
    input: {
      id: string;
      measure: "weight" | "body-fat" | "waist";
      value: {
        value: number;
        unit: string;
      };
      takenAt: string;
      note?: string | null;
    };
    output: {
      id: string;
      measure: string;
      value: {
        value: number;
        unit: string;
      };
      takenAt: string;
      note: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Return the user's readings of a Biometrics metric (one per measure, e.g. `modules.biometrics.weight`) taken from `from` (inclusive) to `to` (exclusive), oldest first, as raw points in the measure's canonical unit. Unpaged: a window holding more than 5000 points fails with `rule_violation` (`too_many_points`); narrow it. Deleted readings are excluded. */
  "modules.biometrics.metricValues": {
    input: {
      metricId: "modules.biometrics.weight" | "modules.biometrics.body-fat" | "modules.biometrics.waist";
      from?: string;
      to?: string;
    };
    output: {
      takenAt: string;
      value: {
        value: number;
        unit: string;
      };
    }[];
  };
}

export const capabilityRoutes = {
  "core.metrics.list": {
    path: "/api/capabilities/core/metrics/list",
    kind: "query",
  },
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
  "modules.biometrics.deleteReading": {
    path: "/api/capabilities/modules/biometrics/deleteReading",
    kind: "command",
  },
  "modules.biometrics.editReading": {
    path: "/api/capabilities/modules/biometrics/editReading",
    kind: "command",
  },
  "modules.biometrics.getReading": {
    path: "/api/capabilities/modules/biometrics/getReading",
    kind: "query",
  },
  "modules.biometrics.listMeasures": {
    path: "/api/capabilities/modules/biometrics/listMeasures",
    kind: "query",
  },
  "modules.biometrics.listReadings": {
    path: "/api/capabilities/modules/biometrics/listReadings",
    kind: "query",
  },
  "modules.biometrics.logReading": {
    path: "/api/capabilities/modules/biometrics/logReading",
    kind: "command",
  },
  "modules.biometrics.metricValues": {
    path: "/api/capabilities/modules/biometrics/metricValues",
    kind: "query",
  },
} as const;
