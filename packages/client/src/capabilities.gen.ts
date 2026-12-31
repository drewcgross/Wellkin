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
  /** List every metric the user's wellness modules offer them: a numeric series (e.g. weight) with its display name (as administrators have published it, if they have), dimension, canonical unit, display precision, plausible range (if any; a scale metric's bounds, its unit `scale:<min>-<max>` and its dimension null), kind, and the id of the capability that returns its values (`{metricId, from, to, last}` → `[{takenAt, value}]`). */
  "core.metrics.list": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        name: string;
        dimension: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count" | "body-mass-index" | "ratio" | null;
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
        } | null;
        kind: "level" | "quantity";
        values: string;
      }[];
    };
  };
  /** Get the user's preferences: the unit system they see and enter measurements in, their IANA timezone, which sets their day boundaries, how dates and times are written, and the first day of their week. */
  "core.prefs.get": {
    input: Record<string, never>;
    output: {
      unitSystem: "metric" | "imperial";
      timeZone: string;
      dateFormat: "month-first" | "day-first" | "iso";
      timeFormat: "12h" | "24h";
      firstDayOfWeek: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
      version: number;
    };
  };
  /** Change the user's preferences: the unit system they see and enter measurements in (stored readings are never converted) their IANA timezone, which sets their day boundaries, how dates and times are written (display only), and the first day of their week. Fails with conflict if expectedVersion is not the current version. */
  "core.prefs.update": {
    input: {
      unitSystem: "metric" | "imperial";
      timeZone: string;
      dateFormat: "month-first" | "day-first" | "iso";
      timeFormat: "12h" | "24h";
      firstDayOfWeek: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
      expectedVersion: number;
    };
    output: {
      unitSystem: "metric" | "imperial";
      timeZone: string;
      dateFormat: "month-first" | "day-first" | "iso";
      timeFormat: "12h" | "24h";
      firstDayOfWeek: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
      version: number;
    };
  };
  /** Get the user: their id and whether they are an administrator. Their name is in their personal details (`system.account.getPersonalDetails`). */
  "core.user.get": {
    input: Record<string, never>;
    output: {
      id: string;
      administrator: boolean;
    };
  };
  /** Change how one of the user's custom measurements is assessed (ADR 0007). For a scale, send its bounds and end labels as they should be: new bounds make a new current definition, and readings already recorded keep the definition they were rated under, never rescaled; from then on the measurement's metric values, charts and goals use only readings under the new one, and a goal set on the old bounds becomes unavailable. New end labels alone reword the current definition in place. A quantity's dimension cannot change, nor can a quantity become a scale or a scale a quantity: make a new measurement instead. Sending a quantity's own dimension changes nothing. Every change bumps the measurement's version. Fails with conflict if expectedVersion is not the measurement's current version, with not_found if the user has no such custom measurement (standard measurements cannot be changed), with invalid_input unless exactly one of `dimension` and `scale` is sent, and with rule_violation on `scale` or `dimension` (`value_type_fixed`), `dimension` (`dimension_fixed`), `scale.max` (`not_above_min`) or `scale.lowLabel`/`scale.highLabel` (over 40 characters trimmed). */
  "modules.biometrics.changeMeasurementDefinition": {
    input: {
      id: string;
      dimension?: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count";
      scale?: {
        min: number;
        max: number;
        lowLabel?: string | null;
        highLabel?: string | null;
      };
      expectedVersion: number;
    };
    output: {
      origin: "custom";
      name: string;
      description: string;
      version: number;
      dimension: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count" | null;
      scale: {
        min: number;
        max: number;
        lowLabel: string | null;
        highLabel: string | null;
      } | null;
      id: string;
      hasReadings: boolean;
      hasEarlierReadings: boolean;
      definition: string | null;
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
      recordable: boolean;
      inputs: string[];
    };
  };
  /** Create a check-in for the user: a name, an optional description and the measurements it records, in order. It is listed after the user's other check-ins. Idempotent on its id: a retry with the same input returns the stored check-in (outcome `replayed`), different input under the same id fails with conflict, and an id another user's check-in has fails with not_found. Fails with rule_violation `not_recordable` on `members.<index>` for a measurement the user cannot record, and `too_many` on `id` when the user already has 50 check-ins. */
  "modules.biometrics.createCheckIn": {
    input: {
      id: string;
      name: string;
      description?: string;
      members: string[];
    };
    output: {
      id: string;
      name: string | null;
      nameKey: string | null;
      description: string | null;
      descriptionKey: string | null;
      members: string[];
      version: number;
    };
  };
  /** Create a custom measurement (e.g. discomfort in the left shoulder) that only the user sees: a name, one description, and how it is assessed: either a quantity of one dimension or a bounded scale of whole numbers with optional end labels. It is listed with the standard measurements and recorded, charted and used in goals like them, as the metric `modules.biometrics.<id>`. A quantity's readings must be finite and within broad sanity bounds for the dimension (a count is a whole number, never negative); a scale's must be whole numbers within its bounds. Idempotent on its id: a retry with the same input returns the stored measurement (outcome `replayed`); different input under the same id fails with conflict, and an id another user's measurement has fails with not_found. Fails with invalid_input unless exactly one of `dimension` and `scale` is sent, and with rule_violation on `name` (blank, or over 80 characters trimmed), `description` (over 500 characters trimmed), `scale.max` (`not_above_min`) or `scale.lowLabel`/`scale.highLabel` (over 40 characters trimmed), and with rule_violation `too_many` on `id` when the user already has 100 custom measurements. */
  "modules.biometrics.createMeasurement": {
    input: {
      id: string;
      name: string;
      description: string;
      dimension?: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count";
      scale?: {
        min: number;
        max: number;
        lowLabel?: string | null;
        highLabel?: string | null;
      };
    };
    output: {
      origin: "custom";
      name: string;
      description: string;
      version: number;
      dimension: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count" | null;
      scale: {
        min: number;
        max: number;
        lowLabel: string | null;
        highLabel: string | null;
      } | null;
      id: string;
      hasReadings: boolean;
      hasEarlierReadings: boolean;
      definition: string | null;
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
      recordable: boolean;
      inputs: string[];
    };
  };
  /** Create a tracking group for the user: a name, an optional description and the measurements in it, in order. It is listed after the user's other tracking groups. Idempotent on its id: a retry with the same input returns the stored tracking group (outcome `replayed`), different input under the same id fails with conflict, and an id another user's tracking group has fails with not_found. Fails with rule_violation `unknown_measurement` on `members.<index>` for a measurement the user cannot see, and `too_many` on `id` when the user already has 50 tracking groups. */
  "modules.biometrics.createTrackingGroup": {
    input: {
      id: string;
      name: string;
      description?: string;
      members: string[];
    };
    output: {
      id: string;
      name: string;
      description: string | null;
      members: string[];
      version: number;
    };
  };
  /** Delete one of the user's check-ins. Recordings made with it are unchanged. A deleted provided check-in is never provided again. Fails with conflict if expectedVersion is not the check-in's current version, and with not_found if there is no such check-in or it was already deleted. */
  "modules.biometrics.deleteCheckIn": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      version: number;
    };
  };
  /** Delete one of the user's readings. It disappears from every list, chart and metric; there is no undo. Deleting the last reading of a recording deletes the recording too (`recordingDeleted`). Fails with conflict if expectedVersion is not the reading's current version, and with not_found if there is no such reading or it was already deleted. */
  "modules.biometrics.deleteReading": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      version: number;
      recordingDeleted: boolean;
    };
  };
  /** Delete one of the user's recordings with all its readings. They disappear from every list, chart and metric; there is no undo. Fails with conflict if expectedVersion is not the recording's current version, and with not_found if there is no such recording or it was already deleted. */
  "modules.biometrics.deleteRecording": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      version: number;
    };
  };
  /** Delete one of the user's tracking groups. Its measurements, their readings and check-ins are unchanged. Fails with conflict if expectedVersion is not the tracking group's current version, and with not_found if there is no such tracking group or it was already deleted. */
  "modules.biometrics.deleteTrackingGroup": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      version: number;
    };
  };
  /** Rename or describe one of the user's check-ins and/or set its members: the measurements it records, in order, replacing the ones it had. Fields left out keep their value. An empty description removes it; a provided check-in then has none, not its default. Recordings made with it are unchanged. Fails with conflict if expectedVersion is not the check-in's current version, with not_found if there is no such check-in, and with rule_violation `not_recordable` on `members.<index>` for a measurement the user cannot record. */
  "modules.biometrics.editCheckIn": {
    input: {
      id: string;
      name?: string;
      description?: string;
      members?: string[];
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string | null;
      nameKey: string | null;
      description: string | null;
      descriptionKey: string | null;
      members: string[];
      version: number;
    };
  };
  /** Rename one of the user's custom measurements and/or change its description. Fields left out keep their value. Its readings, definition and metric are unchanged: how a measurement is assessed changes only through `changeMeasurementDefinition`. Fails with conflict if expectedVersion is not the measurement's current version, with not_found if the user has no such custom measurement (standard measurements cannot be edited), and with rule_violation on `name` (blank, or over 80 characters trimmed) or `description` (over 500 characters trimmed). */
  "modules.biometrics.editMeasurement": {
    input: {
      id: string;
      name?: string;
      description?: string;
      expectedVersion: number;
    };
    output: {
      origin: "custom";
      name: string;
      description: string;
      version: number;
      dimension: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count" | null;
      scale: {
        min: number;
        max: number;
        lowLabel: string | null;
        highLabel: string | null;
      } | null;
      id: string;
      hasReadings: boolean;
      hasEarlierReadings: boolean;
      definition: string | null;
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
      recordable: boolean;
      inputs: string[];
    };
  };
  /** Correct the value of one of the user's readings, in any unit of its definition's dimension (a scale reading in its scale's unit, `scale:<min>-<max>`). Its time and note are its recording's: correct those with editRecording. The measurement and definition never change. Fails with conflict if expectedVersion is not the reading's current version, with not_found if there is no such reading, and with rule_violation on `value` for a value outside the measurement's plausible range or its scale's bounds (`outside_limits`), or not a whole number on a scale or a count (`not_whole_number`). Re-entering the stored value, even in another unit, changes nothing. */
  "modules.biometrics.editReading": {
    input: {
      id: string;
      value: {
        value: number;
        unit: string;
      };
      expectedVersion: number;
    };
    output: {
      id: string;
      measurement: string;
      definition: string;
      recording: {
        id: string;
        version: number;
      };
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
  /** Correct when one of the user's recordings was collected and/or its note; this applies to all its readings. Fields left out keep their value. Fails with conflict if expectedVersion is not the recording's current version, with not_found if there is no such recording, and with rule_violation, naming each changed field, for a time more than 5 minutes in the future or a trimmed note longer than 500 characters. */
  "modules.biometrics.editRecording": {
    input: {
      id: string;
      takenAt?: string;
      note?: string | null;
      expectedVersion: number;
    };
    output: {
      id: string;
      takenAt: string;
      note: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      readings: {
        id: string;
        measurement: string;
        definition: string;
        recording: {
          id: string;
          version: number;
        };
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
    };
  };
  /** Rename or describe one of the user's tracking groups and/or set its members: the measurements in it, in order, replacing the ones it had. Fields left out keep their value; an empty description removes it. Check-ins are unchanged. Fails with conflict if expectedVersion is not the tracking group's current version, with not_found if there is no such tracking group, and with rule_violation `unknown_measurement` on `members.<index>` for a measurement the user cannot see. */
  "modules.biometrics.editTrackingGroup": {
    input: {
      id: string;
      name?: string;
      description?: string;
      members?: string[];
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      description: string | null;
      members: string[];
      version: number;
    };
  };
  /** Calculate one of the user's derived measurements (`bmi`, `waist-to-height`, `waist-to-hip`) from each of its inputs' latest reading, or latest at or before `at`, however old. Returns the value in the measurement's canonical unit, never rounded, with each input reading's value (in the input's canonical unit) and when it was taken; the value is calculated on demand and never stored. While an input has no reading the value is null (unavailable, never zero) and that input's value and time are null. There is no health classification. Its values over time are the metric `modules.biometrics.<measurement>`. */
  "modules.biometrics.getDerivedValue": {
    input: {
      measurement: "bmi" | "waist-to-height" | "waist-to-hip";
      at?: string;
    };
    output: {
      measurement: string;
      value: {
        value: number;
        unit: string;
      } | null;
      takenAt: string | null;
      inputs: {
        measurement: string;
        value: {
          value: number;
          unit: string;
        } | null;
        takenAt: string | null;
      }[];
    };
  };
  /** Get which measurements the user chose to see on Overview: those in one of their tracking groups, or the measurements they recorded most recently. `trackingGroup` is null for the most recently recorded, which is also what a user who never chose sees, and what a user whose chosen tracking group was deleted returns to. */
  "modules.biometrics.getOverviewSource": {
    input: Record<string, never>;
    output: {
      trackingGroup: string | null;
    };
  };
  /** Get one of the user's readings by id, with its value in its definition's canonical unit, its recording's time and note, and the versions to pass back as `expectedVersion` when correcting or deleting it or its recording. Fails with not_found if there is no such reading or it was deleted. */
  "modules.biometrics.getReading": {
    input: {
      id: string;
    };
    output: {
      id: string;
      measurement: string;
      definition: string;
      recording: {
        id: string;
        version: number;
      };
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
  /** Get one of the user's recordings by id, with its time, note and live readings (values in their definitions' canonical units), and the versions to pass back as `expectedVersion` when correcting it or its readings. Fails with not_found if there is no such recording or it was deleted. */
  "modules.biometrics.getRecording": {
    input: {
      id: string;
    };
    output: {
      id: string;
      takenAt: string;
      note: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      readings: {
        id: string;
        measurement: string;
        definition: string;
        recording: {
          id: string;
          version: number;
        };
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
    };
  };
  /** List the user's check-ins in their order: named sets of measurements the user records together, each with its measurement ids in order. A check-in has no schedule; nothing is ever due or missed. A user starts with daily, weekly and recovery check-ins (named by `nameKey` until renamed); each is provided once, and one the user deletes is never provided again. */
  "modules.biometrics.listCheckIns": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        name: string | null;
        nameKey: string | null;
        description: string | null;
        descriptionKey: string | null;
        members: string[];
        version: number;
      }[];
    };
  };
  /** List the measurements the user can see: the standard measurements Wellkin tracks (body size and composition, cardiovascular, respiratory, body temperature, and subjective ratings such as pain on a 0–10 scale), in catalogue order, grouped by category, then the derived measurements Wellkin calculates from them (BMI, waist-to-height and waist-to-hip ratios), then the user's own custom measurements, oldest first. For each: its id, origin, whether the user has any reading of it (for a derived measurement: of each of its inputs, so it has a value) and any under an earlier definition, its current definition's id, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, the smallest y-axis span a chart of it shows, for a scale its bounds and end labels, whether it can be recorded, and the measurements a derived measurement is calculated from. A standard measurement has a category and the UI text keys of its name and description; a custom measurement has no category, the user's own name and description, and a version. Values are in the canonical unit. Listing a measurement never means it is recommended. */
  "modules.biometrics.listMeasurements": {
    input: Record<string, never>;
    output: {
      items: ({
        origin: "standard";
        category: "general" | "body-circumference" | "body-composition" | "cardiovascular" | "respiratory" | "general-physiological" | "subjective" | "derived";
        nameKey: string;
        descriptionKey: string;
        dimension: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count" | "body-mass-index" | "ratio" | null;
        scale: {
          min: number;
          max: number;
          lowLabelKey: string | null;
          highLabelKey: string | null;
        } | null;
        id: string;
        hasReadings: boolean;
        hasEarlierReadings: boolean;
        definition: string | null;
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
        recordable: boolean;
        inputs: string[];
      } | {
        origin: "custom";
        name: string;
        description: string;
        version: number;
        dimension: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count" | null;
        scale: {
          min: number;
          max: number;
          lowLabel: string | null;
          highLabel: string | null;
        } | null;
        id: string;
        hasReadings: boolean;
        hasEarlierReadings: boolean;
        definition: string | null;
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
        recordable: boolean;
        inputs: string[];
      })[];
    };
  };
  /** List the user's readings of one measurement, newest first (by when their recording was collected, then id), optionally only those collected from `from` (inclusive) to `to` (exclusive). Each carries the definition it was assessed under, its value in that definition's canonical unit, and its recording's time and note. Deleted readings are excluded. Paged: pass `nextCursor` back as `cursor`; `limit: 1` gives the latest reading. Fails with invalid_input on `measurement` for a measurement that does not exist or is another user's. */
  "modules.biometrics.listReadings": {
    input: {
      measurement: string;
      from?: string;
      to?: string;
      cursor?: string;
      limit?: number;
    };
    output: {
      items: {
        id: string;
        measurement: string;
        definition: string;
        recording: {
          id: string;
          version: number;
        };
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
  /** List the user's recordings, newest first (by when they were collected, then id), optionally only those collected from `from` (inclusive) to `to` (exclusive). Each carries its time, note and live readings, with values in their definitions' canonical units. Deleted recordings, and so those whose readings were all deleted, are excluded. Paged: pass `nextCursor` back as `cursor`. */
  "modules.biometrics.listRecordings": {
    input: {
      from?: string;
      to?: string;
      cursor?: string;
      limit?: number;
    };
    output: {
      items: {
        id: string;
        takenAt: string;
        note: string | null;
        version: number;
        createdAt: string;
        updatedAt: string;
        readings: {
          id: string;
          measurement: string;
          definition: string;
          recording: {
            id: string;
            version: number;
          };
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
      }[];
      nextCursor: string | null;
    };
  };
  /** List the user's tracking groups in their order: named sets of measurements the user organises for review, each with its measurement ids in order. A tracking group is independent of check-ins: being in one never means a measurement is collected, and it implies no schedule. */
  "modules.biometrics.listTrackingGroups": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        name: string;
        description: string | null;
        members: string[];
        version: number;
      }[];
    };
  };
  /** List the metrics Biometrics offers only the user: one per custom measurement they made, oldest first, named with their own text; a scale metric on its current bounds for a custom scale. Values come from `modules.biometrics.metricValues`. */
  "modules.biometrics.listUserMetrics": {
    input: Record<string, never>;
    output: {
      items: ({
        id: string;
        name: string | {
          text: string;
        };
        dimension: "mass" | "length" | "percent" | "heart-rate" | "pressure" | "time" | "respiratory-rate" | "temperature" | "count" | "body-mass-index" | "ratio";
        canonicalUnit: "kg" | "lb" | "cm" | "in" | "m" | "km" | "ft" | "yd" | "mi" | "percent" | "bpm" | "mmHg" | "ms" | "breaths-per-min" | "celsius" | "fahrenheit" | "count" | "kg-per-m2" | "ratio";
        precision: {
          kg?: number;
          lb?: number;
          cm?: number;
          in?: number;
          m?: number;
          km?: number;
          ft?: number;
          yd?: number;
          mi?: number;
          percent?: number;
          bpm?: number;
          mmHg?: number;
          ms?: number;
          "breaths-per-min"?: number;
          celsius?: number;
          fahrenheit?: number;
          count?: number;
          "kg-per-m2"?: number;
          ratio?: number;
        };
        limits?: {
          min: number;
          max: number;
        };
        kind: "level" | "quantity";
        values: string;
      } | {
        id: string;
        name: string | {
          text: string;
        };
        scale: {
          min: number;
          max: number;
        };
        values: string;
      })[];
    };
  };
  /** Return the user's readings of a Biometrics metric (one per measurement, standard or the user's own, e.g. `modules.biometrics.weight`) collected from `from` (inclusive) to `to` (exclusive), oldest first (only the newest `last` if given), as raw points in the measurement's canonical unit (a scale's unit, `scale:<min>-<max>`, for a measurement rated on a scale), by when their recordings were collected. Only readings under the measurement's current definition count. A derived measurement's metric (e.g. `modules.biometrics.bmi`) has a point at each of its inputs' readings' times once every input has a reading, calculated from each input's latest reading at or before it, however old. Unpaged: a window holding more than 5000 points fails with `rule_violation` (`too_many_points`); narrow it. Deleted readings are excluded. Fails with invalid_input on `metricId` for a metric that is not Biometrics' or is of another user's measurement. */
  "modules.biometrics.metricValues": {
    input: {
      metricId: string;
      from?: string;
      to?: string;
      last?: number;
    };
    output: {
      takenAt: string;
      value: {
        value: number;
        unit: string;
      };
    }[];
  };
  /** Record one or more readings of the user's measurements together as one recording: the instant they were collected, an optional note, and for each reading a value in any unit of its measurement's dimension. Each value is validated against its measurement's current definition and stored under it. Idempotent on the recording id: a retry with the same input returns the stored recording (outcome `replayed`), different input under the same id fails with conflict, as does a reading id already in use. Fails with rule_violation, naming each field (e.g. `readings.0.value`), when a value is outside its measurement's plausible range or its scale's bounds (`outside_limits`), a scale or count value is not a whole number (`not_whole_number`), the time is more than 5 minutes in the future, or the trimmed note is longer than 500 characters. Fails with invalid_input on `readings.<i>.measurement` for a measurement that does not exist or is another user's. */
  "modules.biometrics.recordReadings": {
    input: {
      id: string;
      takenAt: string;
      note?: string | null;
      readings: {
        id: string;
        measurement: string;
        value: {
          value: number;
          unit: string;
        };
      }[];
    };
    output: {
      id: string;
      takenAt: string;
      note: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      readings: {
        id: string;
        measurement: string;
        definition: string;
        recording: {
          id: string;
          version: number;
        };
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
    };
  };
  /** Put the user's check-ins in a new order. `ids` lists every one of the user's check-ins, each once, in the order wanted; each check-in that moves gets a new version. Returns the check-ins in their new order. Fails with conflict when `ids` is not exactly the user's check-ins, e.g. one was created or deleted since they were listed. */
  "modules.biometrics.reorderCheckIns": {
    input: {
      ids: string[];
    };
    output: {
      items: {
        id: string;
        name: string | null;
        nameKey: string | null;
        description: string | null;
        descriptionKey: string | null;
        members: string[];
        version: number;
      }[];
    };
  };
  /** Put the user's tracking groups in a new order. `ids` lists every one of the user's tracking groups, each once, in the order wanted; each tracking group that moves gets a new version. Returns the tracking groups in their new order. Fails with conflict when `ids` is not exactly the user's tracking groups, e.g. one was created or deleted since they were listed. */
  "modules.biometrics.reorderTrackingGroups": {
    input: {
      ids: string[];
    };
    output: {
      items: {
        id: string;
        name: string;
        description: string | null;
        members: string[];
        version: number;
      }[];
    };
  };
  /** Choose which measurements the user sees on Overview: those in one of their tracking groups, or, with `trackingGroup` null, the measurements they recorded most recently. It changes only what Overview shows; tracking groups and readings are unchanged. The last choice made wins: there is no expectedVersion, since a display choice has nothing for a concurrent change to break. Returns the choice as stored. Fails with not_found when `trackingGroup` is not one of the user's tracking groups, or it was deleted. */
  "modules.biometrics.setOverviewSource": {
    input: {
      trackingGroup: string | null;
    };
    output: {
      trackingGroup: string | null;
    };
  };
  /** Close an active goal now, with an optional note. A closed goal is read-only and can't be reopened; its progress is then as of closing, and its metric is free for a new goal. Fails with conflict if expectedVersion is not the goal's current version, with not_found if there is no such goal, with unavailable while no registered module offers its metric (the goal is then read-only), and with rule_violation, naming the field, when the goal is already closed (`state`) or the note is longer than 500 characters (`note`). */
  "modules.goals.closeGoal": {
    input: {
      id: string;
      note?: string | null;
      expectedVersion: number;
    };
    output: {
      id: string;
      metricId: string;
      kind: "reach";
      direction: "at_most" | "at_least";
      target: {
        value: number;
        unit: string;
      };
      deadline: string | null;
      state: "active" | "closed";
      closingNote: string | null;
      closedAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      deadlinePassed: boolean;
      progress: {
        available: true;
        current: {
          takenAt: string;
          value: {
            value: number;
            unit: string;
          };
        } | null;
        remaining: {
          value: number;
          unit: string;
        } | null;
        met: boolean;
        firstMetAt: string | null;
      } | {
        available: false;
      };
    };
  };
  /** Set a goal to reach a target value of a metric (from `core.metrics.list`), at or below (`at_most`) or at or above (`at_least`) it, optionally by a deadline. The goal starts active. Idempotent on its id: a retry with the same input returns the stored goal (outcome `replayed`); different input under the same id fails with conflict, and an id another user's goal has fails with not_found. Fails with unavailable if no registered module offers the metric, and with rule_violation, naming each field, when the metric already has an active goal, the target is outside the metric's plausible range (`outside_limits`) or not a whole number on a scale or count metric (`not_whole_number`), or the deadline is before today in the user's timezone. */
  "modules.goals.createGoal": {
    input: {
      id: string;
      metricId: string;
      kind: "reach";
      direction: "at_most" | "at_least";
      target: {
        value: number;
        unit: string;
      };
      deadline?: string | null;
    };
    output: {
      id: string;
      metricId: string;
      kind: "reach";
      direction: "at_most" | "at_least";
      target: {
        value: number;
        unit: string;
      };
      deadline: string | null;
      state: "active" | "closed";
      closingNote: string | null;
      closedAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      deadlinePassed: boolean;
      progress: {
        available: true;
        current: {
          takenAt: string;
          value: {
            value: number;
            unit: string;
          };
        } | null;
        remaining: {
          value: number;
          unit: string;
        } | null;
        met: boolean;
        firstMetAt: string | null;
      } | {
        available: false;
      };
    };
  };
  /** Change an active goal's target (in any unit of the metric's dimension) and deadline. Fields left out keep their value; the metric and direction cannot change. Returns the goal with fresh progress; an edit that changes nothing stores nothing. Fails with conflict if expectedVersion is not the goal's current version, with not_found if there is no such goal, with unavailable while no registered module offers its metric (the goal is then read-only), and with rule_violation, naming each field, when the goal is closed (`state`), a changed target is outside the metric's plausible range (`outside_limits`) or not a whole number on a scale or count metric (`not_whole_number`), or a changed deadline is before today in the user's timezone. */
  "modules.goals.editGoal": {
    input: {
      id: string;
      target?: {
        value: number;
        unit: string;
      };
      deadline?: string | null;
      expectedVersion: number;
    };
    output: {
      id: string;
      metricId: string;
      kind: "reach";
      direction: "at_most" | "at_least";
      target: {
        value: number;
        unit: string;
      };
      deadline: string | null;
      state: "active" | "closed";
      closingNote: string | null;
      closedAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      deadlinePassed: boolean;
      progress: {
        available: true;
        current: {
          takenAt: string;
          value: {
            value: number;
            unit: string;
          };
        } | null;
        remaining: {
          value: number;
          unit: string;
        } | null;
        met: boolean;
        firstMetAt: string | null;
      } | {
        available: false;
      };
    };
  };
  /** Get one of the user's goals by id, with its derived progress (the metric's current value and when it was taken, the remaining difference or met with the date first met, whether the deadline has passed) and the version to pass back as `expectedVersion` when changing it. Progress is unavailable while the metric's module is. Fails with not_found if there is no such goal. */
  "modules.goals.getGoal": {
    input: {
      id: string;
    };
    output: {
      id: string;
      metricId: string;
      kind: "reach";
      direction: "at_most" | "at_least";
      target: {
        value: number;
        unit: string;
      };
      deadline: string | null;
      state: "active" | "closed";
      closingNote: string | null;
      closedAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      deadlinePassed: boolean;
      progress: {
        available: true;
        current: {
          takenAt: string;
          value: {
            value: number;
            unit: string;
          };
        } | null;
        remaining: {
          value: number;
          unit: string;
        } | null;
        met: boolean;
        firstMetAt: string | null;
      } | {
        available: false;
      };
    };
  };
  /** Return how one of the user's goals evolved, newest first: when it was created (with its target and deadline then), each change of target or deadline from → to, and when it was closed (with the closing note). Targets are in the unit the goal was set in. Readable while the metric's module is unavailable. Fails with not_found if there is no such goal. */
  "modules.goals.goalHistory": {
    input: {
      id: string;
    };
    output: {
      items: ({
        kind: "created";
        at: string;
        target: {
          value: number;
          unit: string;
        };
        deadline: string | null;
      } | {
        kind: "target_changed";
        at: string;
        from: {
          value: number;
          unit: string;
        };
        to: {
          value: number;
          unit: string;
        };
      } | {
        kind: "deadline_changed";
        at: string;
        from: string | null;
        to: string | null;
      } | {
        kind: "closed";
        at: string;
        note: string | null;
      })[];
    };
  };
  /** Return the values of one of the user's goals' metric taken from `from` (inclusive) to `to` (exclusive), oldest first, as raw points in the metric's canonical unit: the series to chart against the goal's target. Read through the metric's own values capability, so a window over its point cap fails with rule_violation (`too_many_points`). Fails with not_found if there is no such goal and with unavailable while the metric's module is. */
  "modules.goals.goalValues": {
    input: {
      id: string;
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
  /** List the user's goals in one state (`active` or `closed`), newest first (by when started, then id), optionally only those started from `from` (inclusive) to `to` (exclusive). Each goal carries its derived progress: the metric's current value and when it was taken, the remaining difference or met with the date first met, and whether the deadline has passed. Paged: pass `nextCursor` back as `cursor`. */
  "modules.goals.listGoals": {
    input: {
      state: "active" | "closed";
      from?: string;
      to?: string;
      cursor?: string;
      limit?: number;
    };
    output: {
      items: {
        id: string;
        metricId: string;
        kind: "reach";
        direction: "at_most" | "at_least";
        target: {
          value: number;
          unit: string;
        };
        deadline: string | null;
        state: "active" | "closed";
        closingNote: string | null;
        closedAt: string | null;
        version: number;
        createdAt: string;
        updatedAt: string;
        deadlinePassed: boolean;
        progress: {
          available: true;
          current: {
            takenAt: string;
            value: {
              value: number;
              unit: string;
            };
          } | null;
          remaining: {
            value: number;
            unit: string;
          } | null;
          met: boolean;
          firstMetAt: string | null;
        } | {
          available: false;
        };
      }[];
      nextCursor: string | null;
    };
  };
  /** Add a reference image to one of the user's own exercises, retired ones included. The image is a JPEG, PNG or WebP file, sent base64-encoded. The file is at most 3144960 bytes, which is 4193280 base64 characters; the request body is at most 4194304 bytes, and a larger one fails with invalid_input before anything else is checked. Shrink a larger source before upload: Wellkin's own app draws it at most 2048 px on its long edge and lowers its quality until it fits. The server turns it upright, shrinks it to at most 1600 px on its long edge, re-encodes it as WebP without any metadata (camera, place), and makes a 320 px thumbnail. An exercise holds up to 5 images. Returns the image's id and thumbnail. Idempotent on id: a retry with the same id returns the stored image (outcome `replayed`). Fails with not_found when the exercise is a system exercise, another user's, deleted or missing, or the id is another exercise's image; with rule_violation on `image` when it isn't a JPEG, PNG or WebP that decodes (`not_image`), has too many pixels (`too_large`), or the exercise already holds 5 (`too_many`). */
  "modules.training.addExerciseImage": {
    input: {
      id: string;
      exercise: string;
      image: string;
    };
    output: {
      id: string;
      thumbnail: string;
    };
  };
  /** Put one of the user's personal tags on an exercise, a system exercise or one of their own, retired ones included, by the tag's name: the user's tag with that name, ignoring case, or a new one when they have none. The exercise itself never changes, and tags are private to the user: another user's tag of the same name is never matched. Putting on a tag already on changes nothing. Returns the tag. Fails with not_found if there is no such exercise or it is another user's, and with rule_violation on `name`: `required` when the name is blank, `too_many` when it would be a new tag and the user already has 100. */
  "modules.training.addPersonalTag": {
    input: {
      exercise: string;
      name: string;
    };
    output: {
      exercise: string;
      tag: {
        id: string;
        name: string;
        version: number;
      };
    };
  };
  /** Add a reference link to one of the user's own exercises, retired ones included: an https address of one video on a site Wellkin allows, with an optional label. Listed after the exercise's other links. Idempotent on its id: a retry with the same input returns the stored link (outcome `replayed`); different input under the same id fails with conflict, and an id another user's link has fails with not_found. Fails with not_found if there is no such exercise or it isn't the user's own (a system exercise's links are an administrator's), and with rule_violation on `url` (`required`; `invalid`: not a web address; `not_https`; `not_allowed`: a site Wellkin doesn't allow, or an address with credentials or a port; `live_stream`: a YouTube live stream, whose link stops working once it ends) or on `exercise` (`too_many`) when it already has 10. */
  "modules.training.addReferenceLink": {
    input: {
      id: string;
      exercise: string;
      url: string;
      label?: string;
    };
    output: {
      id: string;
      url: string;
      label: string | null;
      version: number;
    };
  };
  /** Put one of the user's personal tags on a routine, a Wellkin routine or one of their own, retired and not ready ones included, by the tag's name: the user's tag with that name, ignoring case, or a new one when they have none. A user has one set of tags, for exercises and routines alike. The routine itself never changes, and tags are private to the user: another user's tag of the same name is never matched. Putting on a tag already on changes nothing. Returns the tag. Fails with not_found if there is no such routine or it is another user's, and with rule_violation on `name`: `required` when the name is blank, `too_many` when it would be a new tag and the user already has 100. */
  "modules.training.addRoutinePersonalTag": {
    input: {
      routine: string;
      name: string;
    };
    output: {
      routine: string;
      tag: {
        id: string;
        name: string;
        version: number;
      };
    };
  };
  /** Add a reference image to a system exercise, retired ones included, as addExerciseImage does to a user's own: a JPEG, PNG or WebP file, base64-encoded. The file is at most 3144960 bytes, which is 4193280 base64 characters; the request body is at most 4194304 bytes, and a larger one fails with invalid_input before anything else is checked. Shrink a larger source before upload: Wellkin's own app draws it at most 2048 px on its long edge and lowers its quality until it fits. It is turned upright, shrunk to at most 1600 px, re-encoded as WebP without metadata, with a 320 px thumbnail. Every user sees it. The administrator is responsible for having the right to use it. An exercise holds up to 5 images. Idempotent on id (outcome `replayed`). Fails with not_found if there is no such system exercise or the id is another exercise's image, and with rule_violation on `image` as addExerciseImage does. Administrators only. */
  "modules.training.addSystemExerciseImage": {
    input: {
      id: string;
      exercise: string;
      image: string;
    };
    output: {
      id: string;
      thumbnail: string;
    };
  };
  /** Add a reference link to a system exercise, retired ones included, as addReferenceLink does to a user's own: an https address of one video on a site Wellkin allows, with an optional label, listed after its other links. Every user sees it. Idempotent on its id (outcome `replayed`); different input under the same id fails with conflict. Fails with not_found if there is no such system exercise, and with rule_violation on `url` as addReferenceLink does, or on `exercise` (`too_many`) when it already has 10. Administrators only. */
  "modules.training.addSystemReferenceLink": {
    input: {
      id: string;
      exercise: string;
      url: string;
      label?: string;
    };
    output: {
      id: string;
      url: string;
      label: string | null;
      version: number;
    };
  };
  /** Make a copy of an exercise the user can read, a system one or their own, retired ones included: a new private exercise of the user's with the source's whole definition (name, alternate names, description, instructions, activity category, family, muscle groups, equipment requirement, performance fields, laterality, load basis, distance scale), retired vocabulary items included, and not retired itself. The source's reference links and images are copied onto it in order, as the copy's own, and stay with the copy whatever later happens to the source's. It doesn't carry the source's favourite or personal tags. The copy and its source are independent: editing either never changes the other. Idempotent on id: a retry with the same id and source returns the stored copy (outcome `replayed`) unless either has changed since, which fails with conflict. Fails with not_found when the source is another user's, deleted or missing, or the id is another user's exercise, and with rule_violation on `id` (`too_many`) when the user already has as many exercises as they may. */
  "modules.training.copyExercise": {
    input: {
      id: string;
      source: string;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Make a copy of a routine the user can read, a Wellkin routine or their own, one retired or not ready to use included: a new private routine of the user's, under the name given or else the source's, with the source's description, level, note and every step (sets, series, targets by round, recovery, notes), and not retired itself. Each step keeps the exercise meaning the source adopted, even when its exercise changed, was retired or was removed since. The exercises themselves aren't copied: both routines use the same ones. The copy isn't a favourite, has no personal tags and is in no group. The copy and its source are independent: editing either never changes the other. Idempotent on id: a retry with the same id, source and name returns the stored copy (outcome `replayed`) unless either has changed since, which fails with conflict. Fails with not_found when the source is another user's, deleted or missing, or the id is another user's routine, and with rule_violation on `id` (`too_many`) when the user already has 1000 routines. */
  "modules.training.copyRoutine": {
    input: {
      id: string;
      source: string;
      name?: string;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Create a private exercise, seen only by the user: only a name is required, the rest can be added later with editExercise. Its activity category and family come from getExerciseChoices, its equipment from listEquipment; its muscle groups and performance fields are Wellkin's fixed ids. Idempotent on its id: a retry with the same input returns the stored exercise (outcome `replayed`); different input under the same id fails with conflict, and an id another user's exercise has fails with not_found. Fails with rule_violation on `name` (`required`), on `activityCategoryId`, `familyId`, `muscleGroups`, `performanceFields` or `equipmentRequirement` (`unknown`, or `retired`: a retired item is never chosen anew), on `muscleGroups` (`both`: primary and secondary), `equipmentRequirement` (`repeated`: an item in two needs), `loadBasis` (`without_load`), `distanceScale` (`without_distance`), and on `id` (`too_many`) when the user already has 1000 exercises. */
  "modules.training.createExercise": {
    input: {
      id: string;
      name: string;
      alternateNames?: string[];
      description?: string | null;
      instructions?: string[];
      activityCategoryId?: string | null;
      familyId?: string | null;
      muscleGroups?: {
        primary: string[];
        secondary: string[];
      };
      equipmentRequirement?: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: string[][];
      };
      performanceFields?: string[];
      laterality?: "bilateral" | "unilateral" | "alternating";
      loadBasis?: "total" | "per_implement" | null;
      distanceScale?: "short" | "long" | null;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Create a private routine, seen only by the user: only a name is required, and it is saved whether or not it is ready to use. Its steps are exercises with sets, warm-ups, cooldowns, rests, instructions, and series of exercises, rests and instructions repeated in rounds. Every target is optional; one left out is not zero. Idempotent on its id: a retry with the same input returns the stored routine (outcome `replayed`); different input under the same id fails with conflict, and an id another user's routine has fails with not_found. Fails with conflict when an exercise changed since the exerciseVersion sent, and with rule_violation on `name` (`required`), on `id` (`too_many`: the user already has 1000 routines), on `steps` (`too_many`: too many sets and rounds in all), and on `<step or set id>.<part>`: `exerciseId` (`unknown`, `retired`), `exerciseVersion` (`required`), `id` (`repeated`), `rounds` (`outside_limits`, `not_whole_number`, `not_every_round`), `time` and `recovery` (`outside_limits`, `not_a_range`, `recovery_elsewhere`, `after_last_set`), and `targets.<field>` or `rounds.<index>.<field>` (`not_recorded`, `outside_limits`, `not_whole_number`, `not_a_range`: low must be below high, `with_failure`: reps in reserve beside to failure, `with_distance`: duration beside distance). */
  "modules.training.createRoutine": {
    input: {
      id: string;
      name: string;
      description?: string | null;
      level?: "beginner" | "intermediate" | "advanced" | null;
      note?: string | null;
      steps?: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        exerciseVersion?: number;
        copiedFrom?: string;
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note?: string | null;
          } | null;
          note?: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "instruction";
        text?: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          exerciseVersion?: number;
          copiedFrom?: string;
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note?: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | {
          id: string;
          kind: "instruction";
          text?: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      })[];
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Create a group of system routines to be used together, in order. Users see it once it has at least two routines that aren't retired, all ready to use; one with fewer is saved, hidden. Idempotent on its id: a retry with the same input returns the stored group (outcome `replayed`), and different input under the same id fails with conflict. Fails with rule_violation `required` on `name` without one, `name_taken` on `name` when another group has it, ignoring case, retired groups included, and on `routines.<id>` `unknown` for a routine that isn't a system routine or `retired` for a retired one the group didn't already hold. One that isn't ready to use may be in it, and hides the group from users. Also `too_many` on `id` when there are already 200 groups, retired ones included. Administrators only. */
  "modules.training.createRoutineGroup": {
    input: {
      id: string;
      name: string;
      description?: string | null;
      level?: "beginner" | "intermediate" | "advanced" | null;
      routines: string[];
    };
    output: {
      id: string;
      name: string;
      level: "beginner" | "intermediate" | "advanced" | null;
      description: string | null;
      routines: {
        id: string;
        name: string;
        origin: "system" | "private";
        level: "beginner" | "intermediate" | "advanced" | null;
        ready: boolean;
        hasRetiredExercise: boolean;
        activityCategories: {
          id: string;
          name: string;
          retired: boolean;
        }[];
        exerciseCount: number;
        time: {
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
          estimated: boolean;
        } | null;
        muscles: {
          stretches: boolean;
          primary: {
            id: string;
            sets: number;
          }[];
          primarySets: {
            ids: string[];
            sets: number;
          }[];
          secondary: string[];
          unspecified: string[];
          uncounted: string[];
        };
        equipment: {
          needs: {
            alternatives: {
              id: string;
              name: string;
              retired: boolean;
            }[];
            neededFor: string[];
          }[];
          unspecified: string[];
        };
        group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
        retiredAt: string | null;
      }[];
      visible: boolean;
      retiredAt: string | null;
      version: number;
    };
  };
  /** Create a system exercise, which every user's library shows as a Wellkin exercise. Its input is a whole definition, as createExercise's; its catalogue key is null, so the baseline import never matches it. Idempotent on its id: a retry with the same input returns the stored exercise (outcome `replayed`); different input under the same id fails with conflict, and an id a private exercise has fails with not_found. Fails with rule_violation as createExercise does. A system exercise also needs an activity category (rule_violation `required` on `activityCategoryId`) and an equipment requirement of none or needs, not unknown (`required` on `equipmentRequirement`). Fails with rule_violation on `id` (`too_many`) when there are already 2000 system exercises, retired ones included. Administrators only. */
  "modules.training.createSystemExercise": {
    input: {
      id: string;
      name: string;
      alternateNames?: string[];
      description?: string | null;
      instructions?: string[];
      activityCategoryId?: string | null;
      familyId?: string | null;
      muscleGroups?: {
        primary: string[];
        secondary: string[];
      };
      equipmentRequirement?: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: string[][];
      };
      performanceFields?: string[];
      laterality?: "bilateral" | "unilateral" | "alternating";
      loadBasis?: "total" | "per_implement" | null;
      distanceScale?: "short" | "long" | null;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Create a system routine, which every user finds as a Wellkin routine once it is ready to use. Its input is a whole routine, as createRoutine's, and it is saved whether or not it is ready. A system routine uses system exercises only: a private one, the administrator's own included, fails with rule_violation `unknown` on `<step id>.exerciseId`. Idempotent on its id: a retry with the same input returns the stored routine (outcome `replayed`); different input under the same id fails with conflict, and an id a private routine has fails with not_found. Fails with conflict and rule_violation as createRoutine does, `too_many` on `id` when there are already 2000 system routines, retired ones included. Administrators only. */
  "modules.training.createSystemRoutine": {
    input: {
      id: string;
      name: string;
      description?: string | null;
      level?: "beginner" | "intermediate" | "advanced" | null;
      note?: string | null;
      steps?: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        exerciseVersion?: number;
        copiedFrom?: string;
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note?: string | null;
          } | null;
          note?: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "instruction";
        text?: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          exerciseVersion?: number;
          copiedFrom?: string;
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note?: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | {
          id: string;
          kind: "instruction";
          text?: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      })[];
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Add an item to one of the vocabularies administrators maintain: an activity category (listed after the others), a piece of equipment or an exercise family. It is offered for new choices at once. Idempotent on its id: a retry with the same name returns the stored item (outcome `replayed`), and a different name under the same id fails with conflict. Fails with rule_violation `name_taken` on `name` when another item in the vocabulary has the name, ignoring case, retired items included. Administrators only. */
  "modules.training.createVocabularyItem": {
    input: {
      vocabulary: "activityCategory" | "equipment" | "family";
      id: string;
      name: string;
    };
    output: {
      id: string;
      name: string;
      catalogueKey: string | null;
      retired: boolean;
      version: number;
    };
  };
  /** Replace the definition of one of the user's private exercises, retired or not: every field is sent as it should be, and one left out takes its default, as in createExercise. A retired activity category, family, equipment item, muscle group or performance field the exercise already names may stay; it can't be added anew. System exercises can't be edited here. Fails with conflict if expectedVersion is not the exercise's current version, with not_found if the user has no such private exercise, and with rule_violation as createExercise does. */
  "modules.training.editExercise": {
    input: {
      id: string;
      name: string;
      alternateNames?: string[];
      description?: string | null;
      instructions?: string[];
      activityCategoryId?: string | null;
      familyId?: string | null;
      muscleGroups?: {
        primary: string[];
        secondary: string[];
      };
      equipmentRequirement?: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: string[][];
      };
      performanceFields?: string[];
      laterality?: "bilateral" | "unilateral" | "alternating";
      loadBasis?: "total" | "per_implement" | null;
      distanceScale?: "short" | "long" | null;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Change a reference link on one of the user's own exercises: its address and label, both given in full (a label left out is cleared). Fails with not_found if the user has no such link, it was removed, or it is on a system exercise or another user's; with conflict if expectedVersion is not its current version; and with rule_violation on `url` as addReferenceLink does, except that the address the link already has is kept as it is, even a channel or playlist a new link couldn't have. */
  "modules.training.editReferenceLink": {
    input: {
      id: string;
      url: string;
      label?: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      url: string;
      label: string | null;
      version: number;
    };
  };
  /** Replace one of the user's private routines, retired or not: every field and every step is sent as it should be, and one left out is gone. A step or set keeps its id when it is edited or moved. A step already saved keeps the exercise meaning it adopted, even when its exercise changed, was retired or was removed, unless exerciseVersion is sent, and a copy of it (copiedFrom) does too; otherwise a retired exercise can't be added anew. Wellkin's routines can't be edited here. Fails with conflict if expectedVersion is not the routine's current version, with not_found if the user has no such private routine, and with conflict and rule_violation as createRoutine does. */
  "modules.training.editRoutine": {
    input: {
      id: string;
      name: string;
      description?: string | null;
      level?: "beginner" | "intermediate" | "advanced" | null;
      note?: string | null;
      steps?: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        exerciseVersion?: number;
        copiedFrom?: string;
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note?: string | null;
          } | null;
          note?: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "instruction";
        text?: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          exerciseVersion?: number;
          copiedFrom?: string;
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note?: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | {
          id: string;
          kind: "instruction";
          text?: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      })[];
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Replace a group of routines, retired or not: every field and its whole list of routines are sent as they should be. Users see the change at once, and the routines themselves don't change. Fails with rule_violation `required` on `name` without one, `name_taken` on `name` when another group has it, ignoring case, retired groups included, and on `routines.<id>` `unknown` for a routine that isn't a system routine or `retired` for a retired one the group didn't already hold. One that isn't ready to use may be in it, and hides the group from users. Fails with conflict if expectedVersion is not the group's current version, and with not_found if there is no such group. Administrators only. */
  "modules.training.editRoutineGroup": {
    input: {
      id: string;
      expectedVersion: number;
      name: string;
      description?: string | null;
      level?: "beginner" | "intermediate" | "advanced" | null;
      routines: string[];
    };
    output: {
      id: string;
      name: string;
      level: "beginner" | "intermediate" | "advanced" | null;
      description: string | null;
      routines: {
        id: string;
        name: string;
        origin: "system" | "private";
        level: "beginner" | "intermediate" | "advanced" | null;
        ready: boolean;
        hasRetiredExercise: boolean;
        activityCategories: {
          id: string;
          name: string;
          retired: boolean;
        }[];
        exerciseCount: number;
        time: {
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
          estimated: boolean;
        } | null;
        muscles: {
          stretches: boolean;
          primary: {
            id: string;
            sets: number;
          }[];
          primarySets: {
            ids: string[];
            sets: number;
          }[];
          secondary: string[];
          unspecified: string[];
          uncounted: string[];
        };
        equipment: {
          needs: {
            alternatives: {
              id: string;
              name: string;
              retired: boolean;
            }[];
            neededFor: string[];
          }[];
          unspecified: string[];
        };
        group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
        retiredAt: string | null;
      }[];
      visible: boolean;
      retiredAt: string | null;
      version: number;
    };
  };
  /** Replace the definition of a system exercise, retired or not, as editExercise does for a private one: every field is sent as it should be. Every user sees the change at once; users' copies of it never change. An imported exercise keeps the change: the baseline import never overwrites it. Fails with conflict if expectedVersion is not the exercise's current version, with not_found if there is no such system exercise (a private exercise can't be edited here), and with rule_violation as editExercise does. A system exercise also needs an activity category (rule_violation `required` on `activityCategoryId`) and an equipment requirement of none or needs, not unknown (`required` on `equipmentRequirement`). Administrators only. */
  "modules.training.editSystemExercise": {
    input: {
      id: string;
      name: string;
      alternateNames?: string[];
      description?: string | null;
      instructions?: string[];
      activityCategoryId?: string | null;
      familyId?: string | null;
      muscleGroups?: {
        primary: string[];
        secondary: string[];
      };
      equipmentRequirement?: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: string[][];
      };
      performanceFields?: string[];
      laterality?: "bilateral" | "unilateral" | "alternating";
      loadBasis?: "total" | "per_implement" | null;
      distanceScale?: "short" | "long" | null;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Change a reference link on a system exercise: its address and label, both given in full (a label left out is cleared). Fails with not_found if there is no such link on a system exercise or it was removed, with conflict if expectedVersion is not its current version, and with rule_violation on `url` as editReferenceLink does. Administrators only. */
  "modules.training.editSystemReferenceLink": {
    input: {
      id: string;
      url: string;
      label?: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      url: string;
      label: string | null;
      version: number;
    };
  };
  /** Replace a system routine, retired or not, as editRoutine does for a private one: every field and every step is sent as it should be. Every user sees the change at once; users' copies of it never change. One it leaves not ready to use is saved, and users no longer find it, though a favourite or its address still opens it. A system routine uses system exercises only: a private one, the administrator's own included, fails with rule_violation `unknown` on `<step id>.exerciseId`. Fails with conflict if expectedVersion is not the routine's current version, with not_found if there is no such system routine (a private one can't be edited here), and with conflict and rule_violation as createRoutine does. Administrators only. */
  "modules.training.editSystemRoutine": {
    input: {
      id: string;
      name: string;
      description?: string | null;
      level?: "beginner" | "intermediate" | "advanced" | null;
      note?: string | null;
      steps?: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        exerciseVersion?: number;
        copiedFrom?: string;
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note?: string | null;
          } | null;
          note?: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note?: string | null;
      } | {
        id: string;
        kind: "instruction";
        text?: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          exerciseVersion?: number;
          copiedFrom?: string;
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note?: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | {
          id: string;
          kind: "instruction";
          text?: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note?: string | null;
        } | null;
        note?: string | null;
      })[];
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Get the user's available equipment: what they can use, whether they own it or not. Private to the user: only ever their own list. Never set up reads notSetUp with version 0. */
  "modules.training.getAvailableEquipment": {
    input: Record<string, never>;
    output: {
      available: {
        kind: "notSetUp";
      } | {
        kind: "none";
      } | {
        kind: "items";
        items: {
          id: string;
          name: string;
          retired: boolean;
        }[];
      };
      version: number;
    };
  };
  /** Get one exercise by id: a system exercise or one of the user's own, retired ones included (marked by retiredAt). Returns its name, alternate names, origin, description, numbered instructions, activity category, exercise family, primary and secondary muscle group ids, equipment requirement, the performance field ids that apply in catalogue order, laterality, load basis, distance scale, what its activity category is and the distance its pace is shown per, version, and its reference images' thumbnails in the order they were added (getExerciseImage gives one in full). Vocabulary items come with their current name. Fails with not_found if there is no such exercise or it is another user's. */
  "modules.training.getExercise": {
    input: {
      id: string;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
      activityKind: "strength" | "cardio" | "mobility" | "other" | null;
      paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
      images: {
        id: string;
        thumbnail: string;
      }[];
    };
  };
  /** Get one exercise as it was at a given time: its definition then (name, description, instructions, muscle groups, equipment requirement, performance fields and the rest, as getExercise returns them), marked by retiredAt if it was retired then. Use it to read what an exercise meant when it was used, for example when a workout was done. Vocabulary items come with their current name. Fails with not_found if it didn't exist yet at that time, if it is another user's, or if it has since been removed. */
  "modules.training.getExerciseAsOf": {
    input: {
      id: string;
      at: string;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Get what an exercise can be defined with from Wellkin's administrator-maintained vocabularies: the activity categories, in their own order, and the exercise families, by name; its equipment comes from listEquipment. Retired items are left out: they stay on exercises that name them but are never chosen anew. Muscle groups and performance fields are fixed by Wellkin: see createExercise. */
  "modules.training.getExerciseChoices": {
    input: Record<string, never>;
    output: {
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      families: {
        id: string;
        name: string;
        retired: boolean;
      }[];
    };
  };
  /** Get one reference image in full, of an exercise the user can read (a system exercise or their own): the image at most 1600 px on its long edge as a data:image/webp;base64 URL, with its width and height in pixels. Fails with not_found if there is no such image or its exercise is another user's or deleted. */
  "modules.training.getExerciseImage": {
    input: {
      id: string;
    };
    output: {
      id: string;
      exercise: string;
      image: string;
      width: number;
      height: number;
    };
  };
  /** Get one routine by id: a Wellkin routine or one of the user's own, one retired (marked by retiredAt) or not ready to use included. Returns its name, origin, level, description, note, steps in order with their sets, series, targets, recovery and notes, and each exercise the steps name as it is now. Targets are in canonical units, in the meaning each step adopted; a target or time not stated is absent, never zero. Fails with not_found if there is no such routine or it is another user's. */
  "modules.training.getRoutine": {
    input: {
      id: string;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Get one routine as it was at a given time, whole: its name, level, description, note and every step, set and target then, as getRoutine returns them, marked by retiredAt if it was retired then. The exercises it names come as they are now; what its targets mean is kept on each step. Fails with not_found if it didn't exist yet at that time, if it is another user's, or if it has since been removed. */
  "modules.training.getRoutineAsOf": {
    input: {
      id: string;
      at: string;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Read one of Wellkin's groups of routines as listSystemRoutineGroups lists it, retired or not. Fails with not_found if there is no such group. Administrators only. */
  "modules.training.getSystemRoutineGroup": {
    input: {
      id: string;
    };
    output: {
      id: string;
      name: string;
      level: "beginner" | "intermediate" | "advanced" | null;
      description: string | null;
      routines: {
        id: string;
        name: string;
        origin: "system" | "private";
        level: "beginner" | "intermediate" | "advanced" | null;
        ready: boolean;
        hasRetiredExercise: boolean;
        activityCategories: {
          id: string;
          name: string;
          retired: boolean;
        }[];
        exerciseCount: number;
        time: {
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
          estimated: boolean;
        } | null;
        muscles: {
          stretches: boolean;
          primary: {
            id: string;
            sets: number;
          }[];
          primarySets: {
            ids: string[];
            sets: number;
          }[];
          secondary: string[];
          unspecified: string[];
          uncounted: string[];
        };
        equipment: {
          needs: {
            alternatives: {
              id: string;
              name: string;
              retired: boolean;
            }[];
            neededFor: string[];
          }[];
          unspecified: string[];
        };
        group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
        retiredAt: string | null;
      }[];
      visible: boolean;
      retiredAt: string | null;
      version: number;
    };
  };
  /** List the equipment a user can choose from, by name: every item not retired. Retired items stay where they are already used, marked retired, but are not offered. */
  "modules.training.listEquipment": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        name: string;
        retired: boolean;
      }[];
    };
  };
  /** List the exercises in the user's library: Wellkin's system exercises and the user's own private exercises, never retired ones unless includeRetired asks for the user's own. Ordered by activity category (strength, cardio and so on, in the categories' order; exercises with none last), then by name. For each: its id, name, alternate names, origin (system or private), activity category, and equipment requirement (unknown, none, or needs, each met by any one of its equipment alternatives). Unpaged: there are at most 2000 system exercises and 1000 of the user's own. Listing an exercise never means it is recommended or suitable. */
  "modules.training.listExercises": {
    input: {
      includeRetired?: boolean;
    };
    output: {
      items: {
        id: string;
        name: string;
        alternateNames: string[];
        origin: "system" | "private";
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        family: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        muscleGroups: {
          primary: string[];
          secondary: string[];
        };
        retiredAt: string | null;
      }[];
    };
  };
  /** List the ids of the user's favourite exercises and favourite routines, each in the order they were marked. A favourite stays through its exercise's or routine's retirement, so retired ones may be among them (getExercise and getRoutine mark them retired); the library never lists retired exercises, and listRoutines lists a retired routine only while it is a favourite. Only the user's own favourites, never another user's. Unpaged: at most one per exercise and routine the user can see, and there are at most 2000 system exercises and 1000 of the user's own, and 2000 Wellkin routines and 1000 of the user's own. */
  "modules.training.listFavourites": {
    input: Record<string, never>;
    output: {
      exercises: string[];
      routines: string[];
    };
  };
  /** List the groups a system routine is in, by name, to review them before it is retired or stops being ready to use. Retired groups are left out. Making it not ready would hide every visible one. Unpaged: there are at most 200 groups. Fails with not_found if there is no such system routine. Administrators only. */
  "modules.training.listGroupsUsingRoutine": {
    input: {
      id: string;
    };
    output: {
      items: {
        id: string;
        name: string;
        visible: boolean;
        hiddenIfRetired: boolean;
      }[];
    };
  };
  /** List the user's personal tags by name, each with the ids of the exercises and of the routines it is on, in the order it was put on them. A user has one set of tags, for both. A tag on nothing is listed too, to put on again. A tag stays on an exercise or routine through its retirement, so retired ones may be among them (getExercise and getRoutine mark them retired). Only the user's own tags, never another user's. Unpaged: a user has at most 100 tags. */
  "modules.training.listPersonalTags": {
    input: Record<string, never>;
    output: {
      tags: {
        id: string;
        name: string;
        version: number;
        exercises: string[];
        routines: string[];
      }[];
    };
  };
  /** List an exercise's reference links in the order they were added: a system exercise's or one of the user's own, retired ones included. Each is an https address with an optional label. A link whose site Wellkin has since stopped allowing is still listed, to show as text rather than as a link. Unpaged: an exercise has at most 10. Fails with not_found if there is no such exercise or it is another user's. */
  "modules.training.listReferenceLinks": {
    input: {
      exercise: string;
    };
    output: {
      items: {
        id: string;
        url: string;
        label: string | null;
        version: number;
      }[];
    };
  };
  /** List Wellkin's groups of routines, by name: routines planned to be used together, each group in its own order, which is not a schedule. A group is listed while it isn't retired and has at least two routines that aren't retired, all of them ready to use; a retired routine is left out of its groups until it is restored. A routine can be in several groups. Users can't make or change a group, and their copies of a routine are in none. Unpaged: there are at most 200. */
  "modules.training.listRoutineGroups": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        name: string;
        level: "beginner" | "intermediate" | "advanced" | null;
        description: string | null;
        routines: {
          id: string;
          name: string;
          origin: "system" | "private";
          level: "beginner" | "intermediate" | "advanced" | null;
          ready: boolean;
          hasRetiredExercise: boolean;
          activityCategories: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          exerciseCount: number;
          time: {
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
            estimated: boolean;
          } | null;
          muscles: {
            stretches: boolean;
            primary: {
              id: string;
              sets: number;
            }[];
            primarySets: {
              ids: string[];
              sets: number;
            }[];
            secondary: string[];
            unspecified: string[];
            uncounted: string[];
          };
          equipment: {
            needs: {
              alternatives: {
                id: string;
                name: string;
                retired: boolean;
              }[];
              neededFor: string[];
            }[];
            unspecified: string[];
          };
          group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
          retiredAt: string | null;
        }[];
      }[];
    };
  };
  /** List the routines the user can use: Wellkin's that are ready to use, and all the user's own, never retired ones unless includeRetired asks for the user's own; and beside them the user's favourites that are retired (marked by retiredAt) or Wellkin's not ready to use (marked by ready), to show among favourites only. Ordered by catalogue heading (full body, upper body, lower body, core and hips, cardio, mobility, mixed activities, then those that aren't ready), then by name. Unpaged: there are at most 2000 Wellkin routines and 1000 of the user's own. Listing a routine never means it is recommended or suitable. */
  "modules.training.listRoutines": {
    input: {
      includeRetired?: boolean;
    };
    output: {
      items: {
        id: string;
        name: string;
        origin: "system" | "private";
        level: "beginner" | "intermediate" | "advanced" | null;
        ready: boolean;
        hasRetiredExercise: boolean;
        activityCategories: {
          id: string;
          name: string;
          retired: boolean;
        }[];
        exerciseCount: number;
        time: {
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
          estimated: boolean;
        } | null;
        muscles: {
          stretches: boolean;
          primary: {
            id: string;
            sets: number;
          }[];
          primarySets: {
            ids: string[];
            sets: number;
          }[];
          secondary: string[];
          unspecified: string[];
          uncounted: string[];
        };
        equipment: {
          needs: {
            alternatives: {
              id: string;
              name: string;
              retired: boolean;
            }[];
            neededFor: string[];
          }[];
          unspecified: string[];
        };
        group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
        retiredAt: string | null;
      }[];
    };
  };
  /** List the active system routines that use a system exercise, by name, to review them when it changes or is retired: neither changes a routine. Retired ones are left out, and private ones are neither listed nor counted. Unpaged: there are at most 2000 system routines. Fails with not_found if there is no such system exercise. Administrators only. */
  "modules.training.listRoutinesUsingExercise": {
    input: {
      id: string;
    };
    output: {
      items: {
        id: string;
        name: string;
        hasOlderMeaning: boolean;
      }[];
    };
  };
  /** List Wellkin's system exercises in library order, never a user's private ones: as listExercises lists them, with each one's baseline catalogue key (null for one an administrator added). Retired ones only with includeRetired, marked by retiredAt. Unpaged: there are at most 2000 system exercises. Administrators only. */
  "modules.training.listSystemExercises": {
    input: {
      includeRetired?: boolean;
    };
    output: {
      items: {
        id: string;
        name: string;
        alternateNames: string[];
        origin: "system" | "private";
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        family: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        muscleGroups: {
          primary: string[];
          secondary: string[];
        };
        retiredAt: string | null;
        catalogueKey: string | null;
      }[];
    };
  };
  /** List all of Wellkin's groups of routines by name, retired ones and those users don't see included, each with all its routines. Unpaged: there are at most 200. Administrators only. */
  "modules.training.listSystemRoutineGroups": {
    input: Record<string, never>;
    output: {
      items: {
        id: string;
        name: string;
        level: "beginner" | "intermediate" | "advanced" | null;
        description: string | null;
        routines: {
          id: string;
          name: string;
          origin: "system" | "private";
          level: "beginner" | "intermediate" | "advanced" | null;
          ready: boolean;
          hasRetiredExercise: boolean;
          activityCategories: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          exerciseCount: number;
          time: {
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
            estimated: boolean;
          } | null;
          muscles: {
            stretches: boolean;
            primary: {
              id: string;
              sets: number;
            }[];
            primarySets: {
              ids: string[];
              sets: number;
            }[];
            secondary: string[];
            unspecified: string[];
            uncounted: string[];
          };
          equipment: {
            needs: {
              alternatives: {
                id: string;
                name: string;
                retired: boolean;
              }[];
              neededFor: string[];
            }[];
            unspecified: string[];
          };
          group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
          retiredAt: string | null;
        }[];
        visible: boolean;
        retiredAt: string | null;
        version: number;
      }[];
    };
  };
  /** List Wellkin's system routines as listRoutines orders them, never a user's private ones. Those not ready to use, which users don't find, are listed too, marked by ready. Retired ones only with includeRetired, marked by retiredAt. Unpaged: there are at most 2000 system routines. Administrators only. */
  "modules.training.listSystemRoutines": {
    input: {
      includeRetired?: boolean;
    };
    output: {
      items: {
        id: string;
        name: string;
        origin: "system" | "private";
        level: "beginner" | "intermediate" | "advanced" | null;
        ready: boolean;
        hasRetiredExercise: boolean;
        activityCategories: {
          id: string;
          name: string;
          retired: boolean;
        }[];
        exerciseCount: number;
        time: {
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
          estimated: boolean;
        } | null;
        muscles: {
          stretches: boolean;
          primary: {
            id: string;
            sets: number;
          }[];
          primarySets: {
            ids: string[];
            sets: number;
          }[];
          secondary: string[];
          unspecified: string[];
          uncounted: string[];
        };
        equipment: {
          needs: {
            alternatives: {
              id: string;
              name: string;
              retired: boolean;
            }[];
            neededFor: string[];
          }[];
          unspecified: string[];
        };
        group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
        retiredAt: string | null;
      }[];
    };
  };
  /** List an exercise's variations: the other exercises in its exercise family that the user may see (system exercises and the user's own), never retired ones. Empty when it has no family or is the only one in it. Ordered as the library is. For each: what listExercises gives, its muscle group ids included. Sharing a family never means two exercises work the same muscles, need the same equipment or can replace each other. Works for a retired exercise too. Fails with not_found if there is no such exercise or it is another user's. */
  "modules.training.listVariations": {
    input: {
      id: string;
    };
    output: {
      items: {
        id: string;
        name: string;
        alternateNames: string[];
        origin: "system" | "private";
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        family: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        muscleGroups: {
          primary: string[];
          secondary: string[];
        };
        retiredAt: string | null;
      }[];
    };
  };
  /** List every item of the vocabularies administrators maintain, retired ones included: activity categories in the order the library groups exercises by, equipment and exercise families by name. Each with its id, name, baseline catalogue key (null for one an administrator added), whether it is retired, and its version. Muscle groups and performance fields ship with releases and are not listed here. Administrators only. */
  "modules.training.listVocabularies": {
    input: Record<string, never>;
    output: {
      activityCategories: {
        id: string;
        name: string;
        catalogueKey: string | null;
        retired: boolean;
        version: number;
      }[];
      equipment: {
        id: string;
        name: string;
        catalogueKey: string | null;
        retired: boolean;
        version: number;
      }[];
      families: {
        id: string;
        name: string;
        catalogueKey: string | null;
        retired: boolean;
        version: number;
      }[];
    };
  };
  /** Remove a reference image from one of the user's own exercises. It is deleted for good; copies of the exercise keep their own. Fails with not_found if there is no such image (removing it twice included) or its exercise isn't the user's own. */
  "modules.training.removeExerciseImage": {
    input: {
      id: string;
    };
    output: {
      id: string;
    };
  };
  /** Take one of the user's personal tags off an exercise. The tag itself stays, for other exercises, for routines and to put on again. Taking off a tag that isn't on changes nothing. Fails with not_found if there is no such exercise or tag, or either is another user's. */
  "modules.training.removePersonalTag": {
    input: {
      exercise: string;
      tag: string;
    };
    output: {
      exercise: string;
      tag: string;
    };
  };
  /** Remove a reference link from one of the user's own exercises. Removing one already removed changes nothing. Fails with not_found if the user has no such link, or it is on a system exercise or another user's. */
  "modules.training.removeReferenceLink": {
    input: {
      id: string;
    };
    output: {
      id: string;
    };
  };
  /** Take one of the user's personal tags off a routine. The tag itself stays, for other routines, for exercises and to put on again. Taking off a tag that isn't on changes nothing. Fails with not_found if there is no such routine or tag, or either is another user's. */
  "modules.training.removeRoutinePersonalTag": {
    input: {
      routine: string;
      tag: string;
    };
    output: {
      routine: string;
      tag: string;
    };
  };
  /** Remove a reference image from a system exercise. It is deleted for good; users' copies of the exercise keep their own. Fails with not_found if there is no such image on a system exercise (removing it twice included). Administrators only. */
  "modules.training.removeSystemExerciseImage": {
    input: {
      id: string;
    };
    output: {
      id: string;
    };
  };
  /** Remove a reference link from a system exercise. Removing one already removed changes nothing. Fails with not_found if there is no such link on a system exercise. Administrators only. */
  "modules.training.removeSystemReferenceLink": {
    input: {
      id: string;
    };
    output: {
      id: string;
    };
  };
  /** Rename one of the user's personal tags. Its exercises and routines refer to it, so the new name applies everywhere it is on. Fails with not_found if the user has no such tag, with conflict if expectedVersion is not its current version, and with rule_violation on `name`: `required` when blank, `name_taken` when another of the user's tags has the name, ignoring case. */
  "modules.training.renamePersonalTag": {
    input: {
      tag: string;
      name: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      version: number;
    };
  };
  /** Rename an activity category, piece of equipment or exercise family. Exercises refer to it by id, so the new name shows wherever it is used, on every user's exercises too. Bumps its version. Fails with not_found if the vocabulary has no such item, with conflict if expectedVersion is not its current version, and with rule_violation `name_taken` on `name` when another item in the vocabulary has the name, ignoring case, retired items included. Administrators only. */
  "modules.training.renameVocabularyItem": {
    input: {
      vocabulary: "activityCategory" | "equipment" | "family";
      id: string;
      name: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      catalogueKey: string | null;
      retired: boolean;
      version: number;
    };
  };
  /** Restore one of the user's retired private exercises to the library. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if the user has no such private exercise. */
  "modules.training.restoreExercise": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Restore one of the user's retired private routines, as it was. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if the user has no such private routine. */
  "modules.training.restoreRoutine": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Restore a retired group of routines, as it was: users see it again if its routines allow it. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the group's current version, and with not_found if there is no such group. Administrators only. */
  "modules.training.restoreRoutineGroup": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      level: "beginner" | "intermediate" | "advanced" | null;
      description: string | null;
      routines: {
        id: string;
        name: string;
        origin: "system" | "private";
        level: "beginner" | "intermediate" | "advanced" | null;
        ready: boolean;
        hasRetiredExercise: boolean;
        activityCategories: {
          id: string;
          name: string;
          retired: boolean;
        }[];
        exerciseCount: number;
        time: {
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
          estimated: boolean;
        } | null;
        muscles: {
          stretches: boolean;
          primary: {
            id: string;
            sets: number;
          }[];
          primarySets: {
            ids: string[];
            sets: number;
          }[];
          secondary: string[];
          unspecified: string[];
          uncounted: string[];
        };
        equipment: {
          needs: {
            alternatives: {
              id: string;
              name: string;
              retired: boolean;
            }[];
            neededFor: string[];
          }[];
          unspecified: string[];
        };
        group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
        retiredAt: string | null;
      }[];
      visible: boolean;
      retiredAt: string | null;
      version: number;
    };
  };
  /** Restore a retired system exercise to every user's library. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if there is no such system exercise. Administrators only. */
  "modules.training.restoreSystemExercise": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Restore a retired system routine, as it was: every user finds it again if it is ready to use. Restoring one that isn't retired changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if there is no such system routine. Administrators only. */
  "modules.training.restoreSystemRoutine": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Restore a retired activity category, piece of equipment or exercise family, so it is offered for new choices again. Bumps its version; an item not retired is returned unchanged. Fails with not_found if the vocabulary has no such item, and with conflict if expectedVersion is not its current version. Administrators only. */
  "modules.training.restoreVocabularyItem": {
    input: {
      vocabulary: "activityCategory" | "equipment" | "family";
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      catalogueKey: string | null;
      retired: boolean;
      version: number;
    };
  };
  /** Retire one of the user's private exercises: it leaves the library's list, but stays readable by id with getExercise, marked retired, and listExercises with includeRetired shows it. Restore it with restoreExercise. Exercises are never deleted. Retiring a retired exercise changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if the user has no such private exercise (system exercises can't be retired here). */
  "modules.training.retireExercise": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Retire one of the user's private routines: listRoutines leaves it out unless includeRetired asks for it or it is a favourite, and getRoutine still reads it, marked by retiredAt. Its steps, favourite and personal tags stay, and copies made of it don't change. Restore it with restoreRoutine. Routines are never deleted. Retiring a retired routine changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if the user has no such private routine (Wellkin's can't be retired here). */
  "modules.training.retireRoutine": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Retire a group of routines: users no longer see it, its routines are left alone, and it keeps its name and content to be restored with restoreRoutineGroup. Groups are never deleted. Retiring a retired group changes nothing. Fails with conflict if expectedVersion is not the group's current version, and with not_found if there is no such group. Administrators only. */
  "modules.training.retireRoutineGroup": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      level: "beginner" | "intermediate" | "advanced" | null;
      description: string | null;
      routines: {
        id: string;
        name: string;
        origin: "system" | "private";
        level: "beginner" | "intermediate" | "advanced" | null;
        ready: boolean;
        hasRetiredExercise: boolean;
        activityCategories: {
          id: string;
          name: string;
          retired: boolean;
        }[];
        exerciseCount: number;
        time: {
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
          estimated: boolean;
        } | null;
        muscles: {
          stretches: boolean;
          primary: {
            id: string;
            sets: number;
          }[];
          primarySets: {
            ids: string[];
            sets: number;
          }[];
          secondary: string[];
          unspecified: string[];
          uncounted: string[];
        };
        equipment: {
          needs: {
            alternatives: {
              id: string;
              name: string;
              retired: boolean;
            }[];
            neededFor: string[];
          }[];
          unspecified: string[];
        };
        group: "full_body" | "upper_body" | "lower_body" | "core_and_hips" | "cardio" | "mobility" | "mixed" | "not_ready";
        retiredAt: string | null;
      }[];
      visible: boolean;
      retiredAt: string | null;
      version: number;
    };
  };
  /** Retire a system exercise: it leaves every user's library, but stays readable by id, marked retired, so what was trained keeps its meaning. listSystemExercises with includeRetired lists it; restore it with restoreSystemExercise. Exercises are never deleted, and the baseline import never brings a retired one back. Retiring a retired exercise changes nothing. Fails with conflict if expectedVersion is not the exercise's current version, and with not_found if there is no such system exercise. Administrators only. */
  "modules.training.retireSystemExercise": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      alternateNames: string[];
      origin: "system" | "private";
      activityCategory: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      equipmentRequirement: {
        kind: "unknown";
      } | {
        kind: "none";
      } | {
        kind: "needs";
        needs: {
          id: string;
          name: string;
          retired: boolean;
        }[][];
      };
      family: {
        id: string;
        name: string;
        retired: boolean;
      } | null;
      muscleGroups: {
        primary: string[];
        secondary: string[];
      };
      retiredAt: string | null;
      description: string | null;
      instructions: string[];
      performanceFields: string[];
      laterality: "bilateral" | "unilateral" | "alternating";
      loadBasis: "total" | "per_implement" | null;
      distanceScale: "short" | "long" | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Retire a system routine: users no longer find it, but it stays readable by id, marked retired, and stays among the favourites of those who have it there. listSystemRoutines with includeRetired lists it; restore it with restoreSystemRoutine. Routines are never deleted. Retiring a retired routine changes nothing. Fails with conflict if expectedVersion is not the routine's current version, and with not_found if there is no such system routine. Administrators only. */
  "modules.training.retireSystemRoutine": {
    input: {
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      origin: "system" | "private";
      level: "beginner" | "intermediate" | "advanced" | null;
      ready: boolean;
      hasRetiredExercise: boolean;
      activityCategories: {
        id: string;
        name: string;
        retired: boolean;
      }[];
      exerciseCount: number;
      time: {
        low: {
          value: number;
          unit: "ms";
        };
        high: {
          value: number;
          unit: "ms";
        };
        estimated: boolean;
      } | null;
      muscles: {
        stretches: boolean;
        primary: {
          id: string;
          sets: number;
        }[];
        primarySets: {
          ids: string[];
          sets: number;
        }[];
        secondary: string[];
        unspecified: string[];
        uncounted: string[];
      };
      equipment: {
        needs: {
          alternatives: {
            id: string;
            name: string;
            retired: boolean;
          }[];
          neededFor: string[];
        }[];
        unspecified: string[];
      };
      description: string | null;
      note: string | null;
      steps: ({
        id: string;
        kind: "exercise";
        exerciseId: string;
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        };
        sets: {
          id: string;
          kind: "warm_up" | "working";
          targets: {
            repetitions?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "count";
              };
              high: {
                value: number;
                unit: "count";
              };
            } | {
              kind: "to_failure";
            };
            load?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            assistance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "kg";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "kg";
              };
              high: {
                value: number;
                unit: "kg";
              };
            };
            setting?: {
              kind: "text";
              text: string;
            };
            hold?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "to_failure";
            };
            duration?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            };
            distance?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "m";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "m";
              };
              high: {
                value: number;
                unit: "m";
              };
            };
            pace?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms-per-km";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms-per-km";
              };
              high: {
                value: number;
                unit: "ms-per-km";
              };
            };
            "reps-in-reserve"?: {
              kind: "fixed";
              value: {
                value: number;
                unit: "scale:0-10";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "scale:0-10";
              };
              high: {
                value: number;
                unit: "scale:0-10";
              };
            };
          };
          recovery: {
            time: {
              kind: "fixed";
              value: {
                value: number;
                unit: "ms";
              };
            } | {
              kind: "range";
              low: {
                value: number;
                unit: "ms";
              };
              high: {
                value: number;
                unit: "ms";
              };
            } | null;
            note: string | null;
          } | null;
          note: string | null;
        }[];
        recoveryPer: "step" | "set";
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "warm_up";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "cooldown";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "rest";
        time: {
          kind: "fixed";
          value: {
            value: number;
            unit: "ms";
          };
        } | {
          kind: "range";
          low: {
            value: number;
            unit: "ms";
          };
          high: {
            value: number;
            unit: "ms";
          };
        } | null;
        note: string | null;
      } | {
        id: string;
        kind: "instruction";
        text: string | null;
      } | {
        id: string;
        kind: "series";
        rounds: number;
        steps: ({
          id: string;
          kind: "exercise";
          exerciseId: string;
          meaning: {
            performanceFields: string[];
            laterality: "bilateral" | "unilateral" | "alternating";
            loadBasis: "total" | "per_implement" | null;
            distanceScale: "short" | "long" | null;
          };
          prescription: {
            per: "every_round";
            targets: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            };
          } | {
            per: "by_round";
            rounds: {
              repetitions?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "count";
                };
                high: {
                  value: number;
                  unit: "count";
                };
              } | {
                kind: "to_failure";
              };
              load?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              assistance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "kg";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "kg";
                };
                high: {
                  value: number;
                  unit: "kg";
                };
              };
              setting?: {
                kind: "text";
                text: string;
              };
              hold?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "to_failure";
              };
              duration?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms";
                };
                high: {
                  value: number;
                  unit: "ms";
                };
              };
              distance?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "m";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "m";
                };
                high: {
                  value: number;
                  unit: "m";
                };
              };
              pace?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "ms-per-km";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "ms-per-km";
                };
                high: {
                  value: number;
                  unit: "ms-per-km";
                };
              };
              "reps-in-reserve"?: {
                kind: "fixed";
                value: {
                  value: number;
                  unit: "scale:0-10";
                };
              } | {
                kind: "range";
                low: {
                  value: number;
                  unit: "scale:0-10";
                };
                high: {
                  value: number;
                  unit: "scale:0-10";
                };
              };
            }[];
          };
          note: string | null;
        } | {
          id: string;
          kind: "rest";
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | {
          id: string;
          kind: "instruction";
          text: string | null;
        })[];
        recovery: {
          time: {
            kind: "fixed";
            value: {
              value: number;
              unit: "ms";
            };
          } | {
            kind: "range";
            low: {
              value: number;
              unit: "ms";
            };
            high: {
              value: number;
              unit: "ms";
            };
          } | null;
          note: string | null;
        } | null;
        note: string | null;
      })[];
      exercises: {
        id: string;
        state: "current" | "retired" | "removed";
        name: string | null;
        activityCategory: {
          id: string;
          name: string;
          retired: boolean;
        } | null;
        activityKind: "strength" | "cardio" | "mobility" | "other" | null;
        paceBasis: "kilometer-or-mile" | "500-meters" | "100-meters-or-yards";
        equipmentRequirement: {
          kind: "unknown";
        } | {
          kind: "none";
        } | {
          kind: "needs";
          needs: {
            id: string;
            name: string;
            retired: boolean;
          }[][];
        };
        meaning: {
          performanceFields: string[];
          laterality: "bilateral" | "unilateral" | "alternating";
          loadBasis: "total" | "per_implement" | null;
          distanceScale: "short" | "long" | null;
        } | null;
        version: number | null;
      }[];
      retiredAt: string | null;
      version: number;
      createdAt: string;
      updatedAt: string;
    };
  };
  /** Retire an activity category, piece of equipment or exercise family: it stays on every exercise that names it, marked retired, but is no longer offered for new choices. Never deletes it; restoreVocabularyItem undoes it. Bumps its version; an item already retired is returned unchanged. Fails with not_found if the vocabulary has no such item, and with conflict if expectedVersion is not its current version. Administrators only. */
  "modules.training.retireVocabularyItem": {
    input: {
      vocabulary: "activityCategory" | "equipment" | "family";
      id: string;
      expectedVersion: number;
    };
    output: {
      id: string;
      name: string;
      catalogueKey: string | null;
      retired: boolean;
      version: number;
    };
  };
  /** Replace the user's available equipment: notSetUp clears it, none says they have no equipment, items lists what they can use (up to 500, repeats ignored). Returns it as getAvailableEquipment does. Fails with conflict if expectedVersion is not the current version (0 before the first save), and with rule_violation on `items` for equipment that doesn't exist (`unknown_equipment`) or is retired and not already listed (`retired_equipment`). */
  "modules.training.setAvailableEquipment": {
    input: {
      available: {
        kind: "notSetUp";
      } | {
        kind: "none";
      } | {
        kind: "items";
        items: string[];
      };
      expectedVersion: number;
    };
    output: {
      available: {
        kind: "notSetUp";
      } | {
        kind: "none";
      } | {
        kind: "items";
        items: {
          id: string;
          name: string;
          retired: boolean;
        }[];
      };
      version: number;
    };
  };
  /** Mark or unmark an exercise as one of the user's favourites: a system exercise or one of their own, retired ones included. Favourites are private to the user. Marking one already marked, or unmarking one that isn't, changes nothing. The last choice made wins: there is no expectedVersion. Returns whether it is now a favourite. Fails with not_found if there is no such exercise or it is another user's. */
  "modules.training.setFavourite": {
    input: {
      exercise: string;
      favourite: boolean;
    };
    output: {
      exercise: string;
      favourite: boolean;
    };
  };
  /** Mark or unmark a routine as one of the user's favourites: a Wellkin routine or one of their own, retired and not ready ones included. Favourites are private to the user, and the routine itself never changes. Marking one already marked, or unmarking one that isn't, changes nothing. The last choice made wins: there is no expectedVersion. Returns whether it is now a favourite. Fails with not_found if there is no such routine or it is another user's. */
  "modules.training.setRoutineFavourite": {
    input: {
      routine: string;
      favourite: boolean;
    };
    output: {
      routine: string;
      favourite: boolean;
    };
  };
  /** Choose what the user's avatar shows: their initials or their picture. Choosing initials keeps the picture, so it can be chosen again. Returns the avatar as getAvatar does. Fails with rule_violation on `choice` (`no_picture`) when the picture is chosen and the user has none, and with not_found when the user has no account. */
  "system.account.chooseAvatar": {
    input: {
      choice: "initials" | "picture";
    };
    output: {
      choice: "initials" | "picture";
      initials: string | null;
      picture: string | null;
    };
  };
  /** Get the user's account: their username, in the case they gave it, and their email address, lowercase. Both are unique ignoring case. Fails with not_found when the user has no account. */
  "system.account.getAccount": {
    input: Record<string, never>;
    output: {
      username: string;
      email: string;
    };
  };
  /** Get the user's avatar: their choice, initials (the default) or picture; their initials, the first letter of their first and last name, or of whichever they gave; and their picture as a WebP data URL, or null if they have none. The picture is returned even while the initials are chosen, so it can be shown and chosen again. Initials are null with neither name; the avatar is then a neutral one. The preferred name never changes them. Fails with not_found when the user has no account. */
  "system.account.getAvatar": {
    input: Record<string, never>;
    output: {
      choice: "initials" | "picture";
      initials: string | null;
      picture: string | null;
    };
  };
  /** Get the user's personal details: their first, last and preferred name, pronouns and date of birth (YYYY-MM-DD), each null when not given, and the version. Also their short name (preferred, else first, else null), which greets them, and their full name (first and last, else the short name). Fails with not_found when the user has no account. */
  "system.account.getPersonalDetails": {
    input: Record<string, never>;
    output: {
      firstName: string | null;
      lastName: string | null;
      preferredName: string | null;
      pronouns: string | null;
      dateOfBirth: string | null;
      shortName: string | null;
      fullName: string | null;
      version: number;
    };
  };
  /** Remove the user's picture and return their avatar to their initials. With no picture, nothing changes. Returns the avatar as getAvatar does. Fails with not_found when the user has no account. */
  "system.account.removePicture": {
    input: Record<string, never>;
    output: {
      choice: "initials" | "picture";
      initials: string | null;
      picture: string | null;
    };
  };
  /** Replace the user's personal details: first, last and preferred name (each up to 100 characters), pronouns (up to 40) and date of birth. Every field is optional; one left out, null or blank is cleared. Text is normalized (NFC, trimmed) and refused with invalid_input if it holds control or bidirectional control characters. Returns the details as getPersonalDetails does. Fails with conflict if expectedVersion is not the current version, and with rule_violation on `dateOfBirth` when it is after today in the user's timezone (`in_future`) or more than 130 years before it (`too_long_ago`). */
  "system.account.updatePersonalDetails": {
    input: {
      firstName?: string | null;
      lastName?: string | null;
      preferredName?: string | null;
      pronouns?: string | null;
      dateOfBirth?: string | null;
      expectedVersion: number;
    };
    output: {
      firstName: string | null;
      lastName: string | null;
      preferredName: string | null;
      pronouns: string | null;
      dateOfBirth: string | null;
      shortName: string | null;
      fullName: string | null;
      version: number;
    };
  };
  /** Store a picture as the user's avatar and choose it, replacing any picture they had. The picture is a WebP file of up to 204800 bytes, sent base64-encoded. Returns the avatar as getAvatar does. Fails with rule_violation on `image` when it isn't WebP or its signature doesn't match its length (`not_webp`), or is too large (`too_large`); the previous picture is then kept. Fails with not_found when the user has no account. */
  "system.account.uploadPicture": {
    input: {
      image: string;
    };
    output: {
      choice: "initials" | "picture";
      initials: string | null;
      picture: string | null;
    };
  };
  /** Sum up what publishing or making live a content version would change: the version, the live version's number (null with none, when the defaults are live), and how many content entries of its owner would show different wording. The confirmation before publishing or making live shows it. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only. */
  "system.content.changeSummary": {
    input: {
      version: string;
    };
    output: {
      version: {
        id: string;
        owner: string;
        number: number;
        description: string | null;
        state: "draft" | "live" | "past";
      };
      liveVersion: number | null;
      changed: number;
    };
  };
  /** Create a draft content version for a content owner, with an optional description. It takes the owner's next version number, never one used before, even by a discarded draft. It starts with the live version's customizations; with no live version it has none, so every content entry has its default wording. Several drafts can exist for one owner. Idempotent on its id: a retry with the same input returns the stored draft (outcome `replayed`); a different input under the same id fails with conflict. Fails with not_found for an owner that isn't registered. Administrators only. */
  "system.content.createDraft": {
    input: {
      id: string;
      owner: string;
      description?: string | null;
    };
    output: {
      id: string;
      owner: string;
      number: number;
      description: string | null;
      state: "draft" | "live" | "past";
    };
  };
  /** Change a draft's description; null or blank clears it. The last change wins. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered, and with rule_violation on `id` (`published`) for a published version, which never changes. Administrators only. */
  "system.content.describeDraft": {
    input: {
      id: string;
      description: string | null;
    };
    output: {
      id: string;
      owner: string;
      number: number;
      description: string | null;
      state: "draft" | "live" | "past";
    };
  };
  /** Discard a draft: it is no longer listed or editable, and its number is never given to another version. Fails with not_found for a version that doesn't exist or was already discarded, or whose owner isn't registered, and with rule_violation on `id` (`published`) for a published version, which is kept so it can be made live again. Administrators only. */
  "system.content.discardDraft": {
    input: {
      id: string;
    };
    output: Record<string, never>;
  };
  /** List every content entry of a content version's owner, in catalogue order: its key, key group, presentation type, default wording, the version's wording, whether the version customizes it, the live version's wording, and the parameters the default uses with their descriptions and sample values. Also lists the version's customizations of keys no longer in the owner's catalogue: kept, but used nowhere. Unpaged: an owner's catalogue is fixed in code, so the list is bounded. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only. */
  "system.content.listEntries": {
    input: {
      version: string;
    };
    output: {
      version: {
        id: string;
        owner: string;
        number: number;
        description: string | null;
        state: "draft" | "live" | "past";
      };
      liveVersion: number | null;
      items: {
        key: string;
        group: string;
        presentation: "page-text" | "notification" | "dialog" | "validation-message" | "screen-reader-text";
        defaultWording: string;
        wording: string;
        customized: boolean;
        invalid: boolean;
        liveWording: string;
        parameters: {
          name: string;
          description: string | null;
          sample: string | number | null;
        }[];
        runtimeDescription: string | null;
        dialog: {
          group: string;
          part: "title" | "description" | "action";
        } | null;
        notification: {
          kind: "success" | "error";
        } | null;
      }[];
      unused: {
        key: string;
        wording: string;
      }[];
    };
  };
  /** List every content owner (core, then each registered wellness and system module in registry order) with its content entry count, live version and number of drafts. A module that has gone dark is not listed. Administrators only. */
  "system.content.listOwners": {
    input: Record<string, never>;
    output: {
      items: {
        owner: string;
        name: string;
        entries: number;
        liveVersion: number | null;
        drafts: number;
      }[];
    };
  };
  /** List a content owner's versions, newest number first, each with its number, description and state (draft, live or past). Discarded drafts are not listed. Paged: pass `nextCursor` back as `cursor`. Fails with not_found for an owner that isn't registered. Administrators only. */
  "system.content.listVersions": {
    input: {
      owner: string;
      cursor?: string;
      limit?: number;
    };
    output: {
      items: {
        id: string;
        owner: string;
        number: number;
        description: string | null;
        state: "draft" | "live" | "past";
      }[];
      nextCursor: string | null;
    };
  };
  /** The wording administrators have published: every registered content owner's live customizations, each a content entry's key and its ICU wording, which replaces the default. Entries not listed use their default wording. Never includes a draft's wording. The app loads it once at startup, so a publish shows on the next load. Unpaged: bounded by the owners' catalogues, which are fixed in code. Available to every user. */
  "system.content.liveCustomizations": {
    input: Record<string, never>;
    output: {
      items: {
        key: string;
        wording: string;
      }[];
    };
  };
  /** Make a past version its owner's live version again: that exact version, not a copy, so no new version is created and the version list stays as it was. The live version becomes a past version; other owners are untouched. It brings back wording only: entries the version doesn't customize show today's default wording. Users see the wording the next time they load the app. Returns the version and each content entry whose wording changed, with its earlier and new wording. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered, and with rule_violation on `id` for a draft (`draft`: publish it instead) or the version already live (`live`). Administrators only. */
  "system.content.makeLive": {
    input: {
      id: string;
    };
    output: {
      version: {
        id: string;
        owner: string;
        number: number;
        description: string | null;
        state: "draft" | "live" | "past";
      };
      changes: {
        key: string;
        liveWording: string;
        wording: string;
      }[];
    };
  };
  /** Publish a draft: it becomes its owner's live version, all its customizations at once, and never changes again. The previous live version becomes a past version; other owners are untouched. Publishes exactly the draft's own customizations, even if it started from an older live version: nothing is merged. Users see the new wording the next time they load the app. Returns the published version and each content entry whose wording changed, with its earlier and new wording. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered, and with rule_violation on `id` (`published`) for a version already published. Administrators only. */
  "system.content.publishDraft": {
    input: {
      id: string;
    };
    output: {
      version: {
        id: string;
        owner: string;
        number: number;
        description: string | null;
        state: "draft" | "live" | "past";
      };
      changes: {
        key: string;
        liveWording: string;
        wording: string;
      }[];
    };
  };
  /** Remove a draft's customization of one content entry, so it has its default wording and follows later changes to the default; other versions are unaffected. An entry that isn't customized is left as it is. Fails with not_found for a version that doesn't exist or was discarded, an owner that isn't registered, or a key the owner doesn't have; with rule_violation on `id` (`published`) for a published version. Administrators only. */
  "system.content.resetEntry": {
    input: {
      version: string;
      key: string;
    };
    output: {
      entry: {
        key: string;
        group: string;
        presentation: "page-text" | "notification" | "dialog" | "validation-message" | "screen-reader-text";
        defaultWording: string;
        wording: string;
        customized: boolean;
        invalid: boolean;
        liveWording: string;
        parameters: {
          name: string;
          description: string | null;
          sample: string | number | null;
        }[];
        runtimeDescription: string | null;
        dialog: {
          group: string;
          part: "title" | "description" | "action";
        } | null;
        notification: {
          kind: "success" | "error";
        } | null;
      };
    };
  };
  /** Save one content entry's wording to a draft; other versions are unaffected. Wording identical to the default removes the customization instead. Refused with rule_violation on `wording`: `empty` for blank wording, `invalid_icu` for wording that isn't valid ICU or holds markup, `unknown_parameter` (with `parameters`) for parameters the default wording never receives. Wording that leaves out a parameter the default uses is saved with a `dropped_parameter` warning. The last save wins. Fails with not_found for a version that doesn't exist or was discarded, an owner that isn't registered, or a key the owner doesn't have; with rule_violation on `id` (`published`) for a published version. Administrators only. */
  "system.content.saveEntry": {
    input: {
      version: string;
      key: string;
      wording: string;
    };
    output: {
      entry: {
        key: string;
        group: string;
        presentation: "page-text" | "notification" | "dialog" | "validation-message" | "screen-reader-text";
        defaultWording: string;
        wording: string;
        customized: boolean;
        invalid: boolean;
        liveWording: string;
        parameters: {
          name: string;
          description: string | null;
          sample: string | number | null;
        }[];
        runtimeDescription: string | null;
        dialog: {
          group: string;
          part: "title" | "description" | "action";
        } | null;
        notification: {
          kind: "success" | "error";
        } | null;
      };
      warnings: {
        rule: "dropped_parameter";
        parameters: string[];
      }[];
    };
  };
  /** Get one content version's customizations: each customized content entry's key and its ICU wording, in catalogue order, with the version itself. Entries not listed use their default wording. Previewing a version replaces its owner's live customizations with these on the administrator's client only. Unpaged: bounded by the owner's catalogue, which is fixed in code; customizations of keys no longer in it are left out. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only. */
  "system.content.versionCustomizations": {
    input: {
      version: string;
    };
    output: {
      version: {
        id: string;
        owner: string;
        number: number;
        description: string | null;
        state: "draft" | "live" | "past";
      };
      items: {
        key: string;
        wording: string;
      }[];
    };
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
  "modules.biometrics.changeMeasurementDefinition": {
    path: "/api/capabilities/modules/biometrics/changeMeasurementDefinition",
    kind: "command",
  },
  "modules.biometrics.createCheckIn": {
    path: "/api/capabilities/modules/biometrics/createCheckIn",
    kind: "command",
  },
  "modules.biometrics.createMeasurement": {
    path: "/api/capabilities/modules/biometrics/createMeasurement",
    kind: "command",
  },
  "modules.biometrics.createTrackingGroup": {
    path: "/api/capabilities/modules/biometrics/createTrackingGroup",
    kind: "command",
  },
  "modules.biometrics.deleteCheckIn": {
    path: "/api/capabilities/modules/biometrics/deleteCheckIn",
    kind: "command",
  },
  "modules.biometrics.deleteReading": {
    path: "/api/capabilities/modules/biometrics/deleteReading",
    kind: "command",
  },
  "modules.biometrics.deleteRecording": {
    path: "/api/capabilities/modules/biometrics/deleteRecording",
    kind: "command",
  },
  "modules.biometrics.deleteTrackingGroup": {
    path: "/api/capabilities/modules/biometrics/deleteTrackingGroup",
    kind: "command",
  },
  "modules.biometrics.editCheckIn": {
    path: "/api/capabilities/modules/biometrics/editCheckIn",
    kind: "command",
  },
  "modules.biometrics.editMeasurement": {
    path: "/api/capabilities/modules/biometrics/editMeasurement",
    kind: "command",
  },
  "modules.biometrics.editReading": {
    path: "/api/capabilities/modules/biometrics/editReading",
    kind: "command",
  },
  "modules.biometrics.editRecording": {
    path: "/api/capabilities/modules/biometrics/editRecording",
    kind: "command",
  },
  "modules.biometrics.editTrackingGroup": {
    path: "/api/capabilities/modules/biometrics/editTrackingGroup",
    kind: "command",
  },
  "modules.biometrics.getDerivedValue": {
    path: "/api/capabilities/modules/biometrics/getDerivedValue",
    kind: "query",
  },
  "modules.biometrics.getOverviewSource": {
    path: "/api/capabilities/modules/biometrics/getOverviewSource",
    kind: "query",
  },
  "modules.biometrics.getReading": {
    path: "/api/capabilities/modules/biometrics/getReading",
    kind: "query",
  },
  "modules.biometrics.getRecording": {
    path: "/api/capabilities/modules/biometrics/getRecording",
    kind: "query",
  },
  "modules.biometrics.listCheckIns": {
    path: "/api/capabilities/modules/biometrics/listCheckIns",
    kind: "query",
  },
  "modules.biometrics.listMeasurements": {
    path: "/api/capabilities/modules/biometrics/listMeasurements",
    kind: "query",
  },
  "modules.biometrics.listReadings": {
    path: "/api/capabilities/modules/biometrics/listReadings",
    kind: "query",
  },
  "modules.biometrics.listRecordings": {
    path: "/api/capabilities/modules/biometrics/listRecordings",
    kind: "query",
  },
  "modules.biometrics.listTrackingGroups": {
    path: "/api/capabilities/modules/biometrics/listTrackingGroups",
    kind: "query",
  },
  "modules.biometrics.listUserMetrics": {
    path: "/api/capabilities/modules/biometrics/listUserMetrics",
    kind: "query",
  },
  "modules.biometrics.metricValues": {
    path: "/api/capabilities/modules/biometrics/metricValues",
    kind: "query",
  },
  "modules.biometrics.recordReadings": {
    path: "/api/capabilities/modules/biometrics/recordReadings",
    kind: "command",
  },
  "modules.biometrics.reorderCheckIns": {
    path: "/api/capabilities/modules/biometrics/reorderCheckIns",
    kind: "command",
  },
  "modules.biometrics.reorderTrackingGroups": {
    path: "/api/capabilities/modules/biometrics/reorderTrackingGroups",
    kind: "command",
  },
  "modules.biometrics.setOverviewSource": {
    path: "/api/capabilities/modules/biometrics/setOverviewSource",
    kind: "command",
  },
  "modules.goals.closeGoal": {
    path: "/api/capabilities/modules/goals/closeGoal",
    kind: "command",
  },
  "modules.goals.createGoal": {
    path: "/api/capabilities/modules/goals/createGoal",
    kind: "command",
  },
  "modules.goals.editGoal": {
    path: "/api/capabilities/modules/goals/editGoal",
    kind: "command",
  },
  "modules.goals.getGoal": {
    path: "/api/capabilities/modules/goals/getGoal",
    kind: "query",
  },
  "modules.goals.goalHistory": {
    path: "/api/capabilities/modules/goals/goalHistory",
    kind: "query",
  },
  "modules.goals.goalValues": {
    path: "/api/capabilities/modules/goals/goalValues",
    kind: "query",
  },
  "modules.goals.listGoals": {
    path: "/api/capabilities/modules/goals/listGoals",
    kind: "query",
  },
  "modules.training.addExerciseImage": {
    path: "/api/capabilities/modules/training/addExerciseImage",
    kind: "command",
  },
  "modules.training.addPersonalTag": {
    path: "/api/capabilities/modules/training/addPersonalTag",
    kind: "command",
  },
  "modules.training.addReferenceLink": {
    path: "/api/capabilities/modules/training/addReferenceLink",
    kind: "command",
  },
  "modules.training.addRoutinePersonalTag": {
    path: "/api/capabilities/modules/training/addRoutinePersonalTag",
    kind: "command",
  },
  "modules.training.addSystemExerciseImage": {
    path: "/api/capabilities/modules/training/addSystemExerciseImage",
    kind: "command",
  },
  "modules.training.addSystemReferenceLink": {
    path: "/api/capabilities/modules/training/addSystemReferenceLink",
    kind: "command",
  },
  "modules.training.copyExercise": {
    path: "/api/capabilities/modules/training/copyExercise",
    kind: "command",
  },
  "modules.training.copyRoutine": {
    path: "/api/capabilities/modules/training/copyRoutine",
    kind: "command",
  },
  "modules.training.createExercise": {
    path: "/api/capabilities/modules/training/createExercise",
    kind: "command",
  },
  "modules.training.createRoutine": {
    path: "/api/capabilities/modules/training/createRoutine",
    kind: "command",
  },
  "modules.training.createRoutineGroup": {
    path: "/api/capabilities/modules/training/createRoutineGroup",
    kind: "command",
  },
  "modules.training.createSystemExercise": {
    path: "/api/capabilities/modules/training/createSystemExercise",
    kind: "command",
  },
  "modules.training.createSystemRoutine": {
    path: "/api/capabilities/modules/training/createSystemRoutine",
    kind: "command",
  },
  "modules.training.createVocabularyItem": {
    path: "/api/capabilities/modules/training/createVocabularyItem",
    kind: "command",
  },
  "modules.training.editExercise": {
    path: "/api/capabilities/modules/training/editExercise",
    kind: "command",
  },
  "modules.training.editReferenceLink": {
    path: "/api/capabilities/modules/training/editReferenceLink",
    kind: "command",
  },
  "modules.training.editRoutine": {
    path: "/api/capabilities/modules/training/editRoutine",
    kind: "command",
  },
  "modules.training.editRoutineGroup": {
    path: "/api/capabilities/modules/training/editRoutineGroup",
    kind: "command",
  },
  "modules.training.editSystemExercise": {
    path: "/api/capabilities/modules/training/editSystemExercise",
    kind: "command",
  },
  "modules.training.editSystemReferenceLink": {
    path: "/api/capabilities/modules/training/editSystemReferenceLink",
    kind: "command",
  },
  "modules.training.editSystemRoutine": {
    path: "/api/capabilities/modules/training/editSystemRoutine",
    kind: "command",
  },
  "modules.training.getAvailableEquipment": {
    path: "/api/capabilities/modules/training/getAvailableEquipment",
    kind: "query",
  },
  "modules.training.getExercise": {
    path: "/api/capabilities/modules/training/getExercise",
    kind: "query",
  },
  "modules.training.getExerciseAsOf": {
    path: "/api/capabilities/modules/training/getExerciseAsOf",
    kind: "query",
  },
  "modules.training.getExerciseChoices": {
    path: "/api/capabilities/modules/training/getExerciseChoices",
    kind: "query",
  },
  "modules.training.getExerciseImage": {
    path: "/api/capabilities/modules/training/getExerciseImage",
    kind: "query",
  },
  "modules.training.getRoutine": {
    path: "/api/capabilities/modules/training/getRoutine",
    kind: "query",
  },
  "modules.training.getRoutineAsOf": {
    path: "/api/capabilities/modules/training/getRoutineAsOf",
    kind: "query",
  },
  "modules.training.getSystemRoutineGroup": {
    path: "/api/capabilities/modules/training/getSystemRoutineGroup",
    kind: "query",
  },
  "modules.training.listEquipment": {
    path: "/api/capabilities/modules/training/listEquipment",
    kind: "query",
  },
  "modules.training.listExercises": {
    path: "/api/capabilities/modules/training/listExercises",
    kind: "query",
  },
  "modules.training.listFavourites": {
    path: "/api/capabilities/modules/training/listFavourites",
    kind: "query",
  },
  "modules.training.listGroupsUsingRoutine": {
    path: "/api/capabilities/modules/training/listGroupsUsingRoutine",
    kind: "query",
  },
  "modules.training.listPersonalTags": {
    path: "/api/capabilities/modules/training/listPersonalTags",
    kind: "query",
  },
  "modules.training.listReferenceLinks": {
    path: "/api/capabilities/modules/training/listReferenceLinks",
    kind: "query",
  },
  "modules.training.listRoutineGroups": {
    path: "/api/capabilities/modules/training/listRoutineGroups",
    kind: "query",
  },
  "modules.training.listRoutines": {
    path: "/api/capabilities/modules/training/listRoutines",
    kind: "query",
  },
  "modules.training.listRoutinesUsingExercise": {
    path: "/api/capabilities/modules/training/listRoutinesUsingExercise",
    kind: "query",
  },
  "modules.training.listSystemExercises": {
    path: "/api/capabilities/modules/training/listSystemExercises",
    kind: "query",
  },
  "modules.training.listSystemRoutineGroups": {
    path: "/api/capabilities/modules/training/listSystemRoutineGroups",
    kind: "query",
  },
  "modules.training.listSystemRoutines": {
    path: "/api/capabilities/modules/training/listSystemRoutines",
    kind: "query",
  },
  "modules.training.listVariations": {
    path: "/api/capabilities/modules/training/listVariations",
    kind: "query",
  },
  "modules.training.listVocabularies": {
    path: "/api/capabilities/modules/training/listVocabularies",
    kind: "query",
  },
  "modules.training.removeExerciseImage": {
    path: "/api/capabilities/modules/training/removeExerciseImage",
    kind: "command",
  },
  "modules.training.removePersonalTag": {
    path: "/api/capabilities/modules/training/removePersonalTag",
    kind: "command",
  },
  "modules.training.removeReferenceLink": {
    path: "/api/capabilities/modules/training/removeReferenceLink",
    kind: "command",
  },
  "modules.training.removeRoutinePersonalTag": {
    path: "/api/capabilities/modules/training/removeRoutinePersonalTag",
    kind: "command",
  },
  "modules.training.removeSystemExerciseImage": {
    path: "/api/capabilities/modules/training/removeSystemExerciseImage",
    kind: "command",
  },
  "modules.training.removeSystemReferenceLink": {
    path: "/api/capabilities/modules/training/removeSystemReferenceLink",
    kind: "command",
  },
  "modules.training.renamePersonalTag": {
    path: "/api/capabilities/modules/training/renamePersonalTag",
    kind: "command",
  },
  "modules.training.renameVocabularyItem": {
    path: "/api/capabilities/modules/training/renameVocabularyItem",
    kind: "command",
  },
  "modules.training.restoreExercise": {
    path: "/api/capabilities/modules/training/restoreExercise",
    kind: "command",
  },
  "modules.training.restoreRoutine": {
    path: "/api/capabilities/modules/training/restoreRoutine",
    kind: "command",
  },
  "modules.training.restoreRoutineGroup": {
    path: "/api/capabilities/modules/training/restoreRoutineGroup",
    kind: "command",
  },
  "modules.training.restoreSystemExercise": {
    path: "/api/capabilities/modules/training/restoreSystemExercise",
    kind: "command",
  },
  "modules.training.restoreSystemRoutine": {
    path: "/api/capabilities/modules/training/restoreSystemRoutine",
    kind: "command",
  },
  "modules.training.restoreVocabularyItem": {
    path: "/api/capabilities/modules/training/restoreVocabularyItem",
    kind: "command",
  },
  "modules.training.retireExercise": {
    path: "/api/capabilities/modules/training/retireExercise",
    kind: "command",
  },
  "modules.training.retireRoutine": {
    path: "/api/capabilities/modules/training/retireRoutine",
    kind: "command",
  },
  "modules.training.retireRoutineGroup": {
    path: "/api/capabilities/modules/training/retireRoutineGroup",
    kind: "command",
  },
  "modules.training.retireSystemExercise": {
    path: "/api/capabilities/modules/training/retireSystemExercise",
    kind: "command",
  },
  "modules.training.retireSystemRoutine": {
    path: "/api/capabilities/modules/training/retireSystemRoutine",
    kind: "command",
  },
  "modules.training.retireVocabularyItem": {
    path: "/api/capabilities/modules/training/retireVocabularyItem",
    kind: "command",
  },
  "modules.training.setAvailableEquipment": {
    path: "/api/capabilities/modules/training/setAvailableEquipment",
    kind: "command",
  },
  "modules.training.setFavourite": {
    path: "/api/capabilities/modules/training/setFavourite",
    kind: "command",
  },
  "modules.training.setRoutineFavourite": {
    path: "/api/capabilities/modules/training/setRoutineFavourite",
    kind: "command",
  },
  "system.account.chooseAvatar": {
    path: "/api/capabilities/system/account/chooseAvatar",
    kind: "command",
  },
  "system.account.getAccount": {
    path: "/api/capabilities/system/account/getAccount",
    kind: "query",
  },
  "system.account.getAvatar": {
    path: "/api/capabilities/system/account/getAvatar",
    kind: "query",
  },
  "system.account.getPersonalDetails": {
    path: "/api/capabilities/system/account/getPersonalDetails",
    kind: "query",
  },
  "system.account.removePicture": {
    path: "/api/capabilities/system/account/removePicture",
    kind: "command",
  },
  "system.account.updatePersonalDetails": {
    path: "/api/capabilities/system/account/updatePersonalDetails",
    kind: "command",
  },
  "system.account.uploadPicture": {
    path: "/api/capabilities/system/account/uploadPicture",
    kind: "command",
  },
  "system.content.changeSummary": {
    path: "/api/capabilities/system/content/changeSummary",
    kind: "query",
  },
  "system.content.createDraft": {
    path: "/api/capabilities/system/content/createDraft",
    kind: "command",
  },
  "system.content.describeDraft": {
    path: "/api/capabilities/system/content/describeDraft",
    kind: "command",
  },
  "system.content.discardDraft": {
    path: "/api/capabilities/system/content/discardDraft",
    kind: "command",
  },
  "system.content.listEntries": {
    path: "/api/capabilities/system/content/listEntries",
    kind: "query",
  },
  "system.content.listOwners": {
    path: "/api/capabilities/system/content/listOwners",
    kind: "query",
  },
  "system.content.listVersions": {
    path: "/api/capabilities/system/content/listVersions",
    kind: "query",
  },
  "system.content.liveCustomizations": {
    path: "/api/capabilities/system/content/liveCustomizations",
    kind: "query",
  },
  "system.content.makeLive": {
    path: "/api/capabilities/system/content/makeLive",
    kind: "command",
  },
  "system.content.publishDraft": {
    path: "/api/capabilities/system/content/publishDraft",
    kind: "command",
  },
  "system.content.resetEntry": {
    path: "/api/capabilities/system/content/resetEntry",
    kind: "command",
  },
  "system.content.saveEntry": {
    path: "/api/capabilities/system/content/saveEntry",
    kind: "command",
  },
  "system.content.versionCustomizations": {
    path: "/api/capabilities/system/content/versionCustomizations",
    kind: "query",
  },
} as const;
