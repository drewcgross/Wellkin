import { type SeedVersion, VersionState } from "@wellkin/content/seed";
import { instantAt, plainDateIn, plainTimeIn } from "@wellkin/core";

export const BIOMETRICS_OWNER = "modules.biometrics";

// The live wording every user sees: measurement descriptions only, so no e2e assertion meets it.
const LIVE = {
  "modules.biometrics.measurement.energy.description": "How energetic you feel.",
  "modules.biometrics.measurement.fatigue.description": "How worn out you feel.",
};

/**
 * Biometrics' sample content versions relative to `anchor`: one past, one live and two drafts,
 * each draft started from the live version with its own change. Days are counted on the
 * administrator's calendar in `timeZone`.
 */
export function biometricsVersions(anchor: Date, timeZone: string): SeedVersion[] {
  const today = plainDateIn(anchor, timeZone);
  const time = plainTimeIn(anchor, timeZone);
  // The anchor's wall-clock time `days` calendar days earlier; UTC dates have no DST to skip.
  const daysBefore = (days: number) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - days);
    return instantAt(date.toISOString().slice(0, 10), time, timeZone);
  };
  return [
    {
      description: "First wording pass",
      state: VersionState.Past,
      createdAt: daysBefore(60),
      publishedAt: daysBefore(58),
      customizations: {
        "modules.biometrics.measurement.energy.description": "How much energy you have today.",
      },
    },
    {
      description: "Plainer check-in scales",
      state: VersionState.Live,
      createdAt: daysBefore(30),
      publishedAt: daysBefore(28),
      customizations: LIVE,
    },
    {
      description: "Gentler soreness",
      state: VersionState.Draft,
      createdAt: daysBefore(10),
      customizations: {
        ...LIVE,
        "modules.biometrics.measurement.soreness.description": "How achy your muscles feel.",
      },
    },
    {
      description: "Clearer pain wording",
      state: VersionState.Draft,
      createdAt: daysBefore(3),
      customizations: {
        ...LIVE,
        "modules.biometrics.measurement.pain.description": "How much it hurts right now.",
      },
    },
  ];
}
