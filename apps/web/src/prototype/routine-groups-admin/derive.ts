/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). What the canvas works out from a group's routines: who sees it, its muscle
// coverage and what is missing. Nothing here is stored.
import { type Group, type Routine, RS } from "./data.ts";

const MUSCLES: Record<string, string> = {
  neck: "Neck",
  traps: "Traps",
  shoulders: "Shoulders",
  chest: "Chest",
  biceps: "Biceps",
  triceps: "Triceps",
  forearms: "Forearms",
  abdominals: "Abdominals",
  obliques: "Obliques",
  "upper-back": "Upper back",
  lats: "Lats",
  "lower-back": "Lower back",
  glutes: "Glutes",
  "hip-flexors": "Hip flexors",
  abductors: "Abductors",
  adductors: "Adductors",
  quadriceps: "Quadriceps",
  hamstrings: "Hamstrings",
  calves: "Calves",
};
export type Fills = Record<string, string>;

export const NAME_MAX = 80;
export const DESCRIPTION_MAX = 300;

export const by = (id: string): Routine => {
  const found = RS.find((r) => r.id === id);
  if (!found) throw new Error(`No routine ${id}`);
  return found;
};
export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
export const plural = (n: number, word = "routine") => `${n} ${word}${n === 1 ? "" : "s"}`;
const join = (a: string[]) =>
  a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`;
const nowrap = (s: string) => s.replace(/ /g, "\u00a0");
export const names = (rs: Routine[]) => join(rs.map((r) => r.name));
const are = (rs: Routine[]) => (rs.length > 1 ? "are" : "is");

/** The routines users see, or would see. */
export const shown = (ids: string[]) => ids.map(by).filter((r) => !r.st);

export interface Visibility {
  visible: boolean;
  detail: string;
  why: string;
  notReady: Routine[];
}

/** Who sees the group, from its routines as they are now. */
export function visibilityOf(ids: string[], retired?: boolean): Visibility {
  const rs = ids.map(by);
  const n = rs.length;
  const ok = rs.filter((r) => !r.st);
  const gone = rs.filter((r) => r.st === "r");
  const notReady = rs.filter((r) => r.st === "n");
  const visible = !retired && !notReady.length && ok.length > 1;
  const also = gone.length ? ` ${names(gone)} ${are(gone)} retired.` : "";
  const allRetired = !ok.length && gone.length > 0;
  let detail: string;
  if (retired) detail = "This group is retired. Restore it to list it again.";
  else if (notReady.length) detail = `${names(notReady)} ${are(notReady)} not ready to use.`;
  else if (allRetired) detail = "All routines are retired.";
  else if (ok.length < 2) detail = `Requires at least 2 routines.${also}`;
  else if (gone.length)
    detail = `Users see ${ok.length > 4 ? `${ok.length} of ${n} routines` : names(ok)}.${also}`;
  else detail = `${n === 2 ? "Both" : `All ${n}`} routines are ready to use.`;
  let why = "";
  if (retired) why = "";
  else if (notReady.length) why = `${plural(notReady.length)} not ready`;
  else if (allRetired) why = "All routines are retired";
  else if (ok.length < 2)
    why = `Requires at least 2 routines${gone.length ? ` · ${gone.length} retired` : ""}`;
  else if (gone.length) why = `${ok.length} of ${n} routines visible · ${gone.length} retired`;
  return { visible, detail, why, notReady };
}

export interface Status {
  ok: boolean;
  title: string;
  detail: string;
  notReady: Routine[];
}

/** One status: what users see now, and saving only when it would change that. */
export function statusOf(draft: string[], base: Group | null): Status {
  const now = visibilityOf(base?.rs ?? [], base?.ret);
  const next = visibilityOf(draft, base?.ret);
  const flips = !!base && next.visible !== now.visible;
  let title: string;
  if (!base) title = next.visible ? "Visible after saving" : "Hidden after saving";
  else if (flips)
    title = now.visible ? "Visible now, hidden after saving" : "Hidden now, visible after saving";
  else title = next.visible ? "Visible to users" : "Hidden from users";
  const later = !base || flips || next.detail !== now.detail;
  const detail = later
    ? next.detail.replace(
        "Users see ",
        !base || flips ? "Users will see " : "After saving, users will see ",
      )
    : next.detail;
  return { ok: next.visible && !!base && !flips, title, detail, notReady: next.notReady };
}

const KEYS = Object.keys(MUSCLES);
/** Fills for the small figures: primary muscles only. */
export const thumbFills = (r: Routine): Fills =>
  Object.fromEntries(
    KEYS.map((m) => [m.replace(/-/g, "_"), r.p[m] ? "var(--wk-figure-primary)" : "none"]),
  );
/** Fills for the full figures: primary, secondary, or neutral. */
export const bodyFills = (p: Record<string, number>, also: string[]): Fills =>
  Object.fromEntries(
    KEYS.map((m) => [
      m.replace(/-/g, "_"),
      p[m]
        ? "var(--wk-figure-primary)"
        : also.includes(m)
          ? "var(--wk-figure-secondary)"
          : "var(--wk-figure-neutral)",
    ]),
  );
export const countsOf = (p: Record<string, number>) =>
  Object.entries(p)
    .map(([m, n]) => ({ name: MUSCLES[m] ?? m, n }))
    // Ties by name, so reordering routines never moves a muscle.
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    .map(({ name, n }) => ({ name, sets: plural(n, "set") }));

const lowerAfterFirst = (a: string[]) =>
  join(a.map((z, i) => (i ? (z[0] ?? "").toLowerCase() + z.slice(1) : z)));
export interface Gaps {
  timed: string;
  unknown: string;
}
export function gapsOf(rs: Routine[]): Gaps {
  const timed = [...new Set(rs.flatMap((r) => r.timed))];
  const unknown = [...new Set(rs.flatMap((r) => r.unk))];
  return {
    timed: timed.length ? `Activities without working sets: ${lowerAfterFirst(timed)}.` : "",
    unknown: unknown.length
      ? `${lowerAfterFirst(unknown)}. Unshaded muscles may still be worked.`
      : "",
  };
}

const missing = (r: Routine) => (!r.unk.length ? "" : Object.keys(r.p).length ? "some" : "none");
export const muscleNote = (r: Routine) =>
  ({ some: "Some muscles not specified", none: "Muscles not specified", "": "" })[missing(r)];
export const hasMissing = (rs: Routine[]) => rs.some((r) => missing(r));
export function explain(rs: Routine[]): string {
  const none = rs.filter((r) => missing(r) === "none");
  const some = rs.filter((r) => missing(r) === "some");
  return [
    none.length ? `Muscles not specified: ${names(none)}.` : "",
    some.length ? `Some muscles not specified: ${names(some)}.` : "",
    "Unshaded muscles may still be worked.",
  ]
    .filter(Boolean)
    .join(" ");
}

const dots = (parts: (string | number | false)[]) => parts.filter(Boolean).join(" · ");
export const factsOf = (r: Routine) => dots([r.level, nowrap(r.time)]);
export const rowFacts = (r: Routine, phone: boolean) =>
  dots([factsOf(r), !phone && missing(r) !== "none" && r.mt, muscleNote(r)]);
export const libraryFacts = (r: Routine) => dots([factsOf(r), muscleNote(r)]);
export const previewFacts = (r: Routine) =>
  dots([r.level, plural(r.n, "exercise"), nowrap(r.time)]);

/** A group's row in the list: up to `max` routines, one more rather than "+1 more". */
export function listRow(g: Group, max: number) {
  const v = visibilityOf(g.rs, g.ret);
  const rs = shown(g.rs);
  const mins = rs.map((r) => r.mins).filter(Boolean);
  const lo = Math.min(...mins);
  const hi = Math.max(...mins);
  const cut = rs.length > max + 1 ? max : rs.length;
  const rest = rs.length - cut;
  const more = rest ? `+${rest}\u00a0more` : "";
  const range = lo === hi ? `${lo}` : `${lo}\u2060–\u2060${hi}`;
  return {
    v,
    routines: rs,
    figures: rs.slice(0, cut),
    more,
    meta: dots([
      g.level,
      plural(g.rs.length),
      mins.length > 0 && nowrap(`About ${range} min${rs.length > 1 ? " each" : ""}`),
    ]),
    names: rs.length
      ? [...rs.slice(0, cut).map((r) => r.name), ...(more ? [more] : [])].join(", ")
      : "No visible routines",
  };
}
