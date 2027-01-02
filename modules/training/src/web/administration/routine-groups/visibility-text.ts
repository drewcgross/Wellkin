import {
  type GroupStanding,
  HiddenBecause,
  MOST_NAMED,
  SavingEffect,
} from "../../../routine/group-status.ts";
import { FEWEST_SEEN } from "../../../routine/group-visibility.ts";
import { exercisesText } from "../../names-text.ts";
import type { Say, TrainingText } from "../../training-text.ts";

// Whether users see a group of routines, and why, in words: short in the list, and in full over
// the routines in the editor.

type Named = { id: string; name: string; ready: boolean; isRetired: boolean };
type Standing = GroupStanding<Named>;

const MIN = String(FEWEST_SEEN);
const namesOf = (routines: readonly Named[]) => exercisesText(routines.map(({ name }) => name));

const retiredCount = (count: number): TrainingText => ({
  key: "modules.training.administration.groups.why.retired",
  values: { count },
});

/** The reason under a group's visibility in the list, or null when there is nothing to add. */
export function reasonText(
  { seen, because, retired, notReady }: Standing,
  all: number,
  say: Say,
): string | null {
  const alsoRetired = retired.length > 0 ? [say(retiredCount(retired.length))] : [];
  switch (because) {
    case HiddenBecause.GroupRetired:
      return null;
    case HiddenBecause.NotReady:
      return say({
        key: "modules.training.administration.groups.why.notReady",
        values: { count: notReady.length },
      });
    case HiddenBecause.AllRetired:
      return say({ key: "modules.training.administration.groups.why.allRetired" });
    case HiddenBecause.TooFew:
      return [
        say({
          key: "modules.training.administration.groups.why.tooFew",
          values: { min: MIN },
        }),
        ...alsoRetired,
      ].join(" · ");
    case null:
      break;
  }
  if (seen === null || retired.length === 0) return null;
  return [
    say({
      key: "modules.training.administration.groups.why.someSeen",
      values: { seen: String(seen.length), all: String(all) },
    }),
    ...alsoRetired,
  ].join(" · ");
}

/** The editor's one status: for the routines on screen, and saving only where that changes it. */
export function statusTitle(effect: SavingEffect, { seen }: Standing): TrainingText {
  const isSeen = seen !== null;
  switch (effect) {
    case SavingEffect.First:
      return isSeen
        ? { key: "modules.training.administration.groups.status.visibleFirst" }
        : { key: "modules.training.administration.groups.status.hiddenFirst" };
    case SavingEffect.Shows:
      return { key: "modules.training.administration.groups.status.shows" };
    case SavingEffect.Hides:
      return { key: "modules.training.administration.groups.status.hides" };
    case SavingEffect.None:
    case SavingEffect.Changes:
      break;
  }
  return isSeen
    ? { key: "modules.training.administration.groups.status.visible" }
    : { key: "modules.training.administration.groups.status.hidden" };
}

const SEE = {
  [SavingEffect.None]: "modules.training.administration.groups.status.see",
  [SavingEffect.First]: "modules.training.administration.groups.status.willSee",
  [SavingEffect.Shows]: "modules.training.administration.groups.status.willSee",
  [SavingEffect.Hides]: "modules.training.administration.groups.status.willSee",
  [SavingEffect.Changes]: "modules.training.administration.groups.status.seeAfter",
} as const satisfies Record<SavingEffect, TrainingText["key"]>;

/** Why, after the title. */
export function statusDetail(
  effect: SavingEffect,
  { seen, because, retired, notReady }: Standing,
  all: number,
  say: Say,
): string {
  const alsoRetired =
    retired.length > 0
      ? [
          say({
            key: "modules.training.administration.groups.status.retired",
            values: { count: retired.length, names: namesOf(retired) },
          }),
        ]
      : [];
  switch (because) {
    case HiddenBecause.GroupRetired:
      return say({ key: "modules.training.administration.groups.status.groupRetired" });
    case HiddenBecause.NotReady:
      return say({
        key: "modules.training.administration.groups.status.notReady",
        values: { count: notReady.length, names: namesOf(notReady) },
      });
    case HiddenBecause.AllRetired:
      return say({ key: "modules.training.administration.groups.status.allRetired" });
    case HiddenBecause.TooFew:
      return [
        say({
          key: "modules.training.administration.groups.status.tooFew",
          values: { min: MIN },
        }),
        ...alsoRetired,
      ].join(" ");
    case null:
      break;
  }
  const shown = seen ?? [];
  if (retired.length === 0) {
    return say({
      key: "modules.training.administration.groups.status.ready",
      values: { count: shown.length },
    });
  }
  const routines =
    shown.length > MOST_NAMED
      ? say({
          key: "modules.training.administration.groups.status.someOf",
          values: { seen: String(shown.length), all: String(all) },
        })
      : namesOf(shown);
  return [say({ key: SEE[effect], values: { routines } }), ...alsoRetired].join(" ");
}
