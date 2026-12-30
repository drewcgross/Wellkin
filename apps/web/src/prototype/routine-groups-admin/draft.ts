/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). What the editor holds until it is saved.
import type { Group } from "./data.ts";
import type { Init } from "./store.tsx";

const LONG = {
  name: "Full strength, conditioning and mobility rotation for experienced lifters",
  desc: "Twelve routines for four weeks of varied training, from heavy barbell days to easy runs.\n\nStart anywhere: each one stands alone. Leave a day between two routines that work the same muscles.",
};

export interface Draft {
  name: string;
  level: string;
  desc: string;
  showDesc: boolean;
  rs: string[];
}
export const load = (g: Group | null): Draft => ({
  name: g?.name ?? "",
  level: g?.level ?? "",
  desc: g?.desc ?? "",
  showDesc: !!g?.desc,
  rs: [...(g?.rs ?? [])],
});
export const moved = (ids: string[], id: string, at: number) => {
  const next = ids.filter((z) => z !== id);
  next.splice(at - 1, 0, id);
  return next;
};
export function startOf(init: Init, base: Group | null): Draft {
  const draft = { ...load(base), ...(init.long ? LONG : {}) };
  if (init.add) draft.rs = [...draft.rs, ...init.add];
  if (init.lift) draft.rs = moved(draft.rs, init.lift[0], init.lift[1]);
  return draft;
}

export interface Errors {
  name: string;
  desc: boolean;
  routines: boolean;
}
export const NO_ERRORS: Errors = { name: "", desc: false, routines: false };
