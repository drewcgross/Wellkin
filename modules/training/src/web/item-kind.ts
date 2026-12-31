/** What a user can mark as a favourite and tag: an exercise or a routine. */
export type ItemKind = "exercise" | "routine";

/** What a read calls the items of each kind. */
export const LISTED_AS = {
  exercise: "exercises",
  routine: "routines",
} as const satisfies Record<ItemKind, string>;
