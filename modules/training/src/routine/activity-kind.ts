// What an activity category is, for rules that depend on it. An administrator may rename a
// category, so its kind comes from the catalogue key it was imported with, never its name.

export const ActivityKind = {
  Strength: "strength",
  Cardio: "cardio",
  Mobility: "mobility",
  /** Any other category, an administrator's own included. */
  Other: "other",
} as const;
export type ActivityKind = (typeof ActivityKind)[keyof typeof ActivityKind];

const BY_KEY: ReadonlyMap<string, ActivityKind> = new Map([
  ["strength", ActivityKind.Strength],
  ["cardio", ActivityKind.Cardio],
  ["mobility", ActivityKind.Mobility],
]);

/** The kind of the category with `catalogueKey`; an administrator's own category has no key. */
export const activityKindOf = (catalogueKey: string | null): ActivityKind =>
  BY_KEY.get(catalogueKey ?? "") ?? ActivityKind.Other;
