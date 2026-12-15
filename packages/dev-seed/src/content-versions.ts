import { type SeedVersion, VersionState } from "@wellkin/content/seed";

export const BIOMETRICS_OWNER = "modules.biometrics";

const DAY_MS = 86_400_000;

// The live wording every user sees: measure descriptions only, so no e2e assertion meets it.
const LIVE = {
  "modules.biometrics.measure.energy.description": "How energetic you feel.",
  "modules.biometrics.measure.fatigue.description": "How worn out you feel.",
};

/**
 * Biometrics' sample content versions relative to `anchor` (spec #101 "Seed"): one past, one
 * live and two drafts, each draft started from the live version with its own change.
 */
export function biometricsVersions(anchor: Date): SeedVersion[] {
  const daysBefore = (days: number) => new Date(anchor.getTime() - days * DAY_MS);
  return [
    {
      description: "First wording pass",
      state: VersionState.Past,
      createdAt: daysBefore(60),
      publishedAt: daysBefore(58),
      customizations: {
        "modules.biometrics.measure.energy.description": "How much energy you have today.",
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
        "modules.biometrics.measure.soreness.description": "How achy your muscles feel.",
      },
    },
    {
      description: "Clearer pain wording",
      state: VersionState.Draft,
      createdAt: daysBefore(3),
      customizations: {
        ...LIVE,
        "modules.biometrics.measure.pain.description": "How much it hurts right now.",
      },
    },
  ];
}
