import type { AvailableEquipment } from "../../equipment-fit.ts";
import {
  EquipmentStatus,
  equipmentStatusOf,
  heldOf,
  isMissing,
} from "../../routine/routine-equipment.ts";
import type { RoutineMuscles } from "../../routine/routine-muscles.ts";
import { MUSCLE_GROUPS } from "../../vocabulary/muscle-groups.ts";
import type { TrainingText } from "../training-text.ts";
import { exercisesText, listOf, lowerFirst, phraseOf } from "./activities-text.ts";
import { involvementIn, setsFor } from "./routine-muscle-filter.ts";
import type { RoutineSummary } from "./routines-query.ts";

// What a routine says about its muscles and equipment, in words.

type Say = (descriptor: TrainingText) => string;
type Equipment = RoutineSummary["equipment"];
interface Need {
  alternatives: readonly { name: string }[];
}

export const muscleName = (id: string): string =>
  MUSCLE_GROUPS.find((group) => group.id === id)?.name ?? id;

/** A routine's muscles on one line, those with most sets first, and past `most` how many more. */
export function musclesLine(
  { stretches, primary, secondary, unspecified }: RoutineMuscles,
  most: number,
  say: Say,
): string {
  const [ids, only] =
    primary.length > 0 ? [primary.map(({ id }) => id), false] : [secondary, secondary.length > 0];
  if (ids.length === 0) return say({ key: "modules.training.variations.musclesUnspecified" });
  const names = ids.map(muscleName).map((name, index) =>
    // The first starts the line, unless a word before it does.
    index === 0 && !stretches && !only ? name : lowerFirst(name),
  );
  const listed =
    names.length <= most
      ? (stretches || only ? phraseOf : listOf)(names)
      : say({
          key: "modules.training.routines.muscles.more",
          values: {
            muscles: names.slice(0, most).join(", "),
            count: String(names.length - most),
          },
        }).replace(/ (?=\+\d+$)/, "\u00a0");
  const muscles = only
    ? say({ key: "modules.training.routines.muscles.secondary", values: { muscles: listed } })
    : stretches
      ? say({ key: "modules.training.routines.muscles.stretched", values: { muscles: listed } })
      : listed;
  return unspecified.length > 0
    ? say({ key: "modules.training.routines.muscles.partial", values: { muscles } })
    : muscles;
}

/** The muscles chosen, inside a sentence: the one by name, several as "these muscles". */
export const chosenPhrase = (ids: readonly string[], say: Say): string =>
  ids.length === 1
    ? phraseOf(ids.map(muscleName))
    : say({ key: "modules.training.routines.byMuscle.these" });

/** The sets a routine works the muscles `work` with, as primary; null without any. */
export function workedLine(
  muscles: RoutineMuscles,
  work: readonly string[],
  say: Say,
): string | null {
  const sets = setsFor(muscles, work);
  if (sets === 0) return null;
  return say({
    key: "modules.training.routines.byMuscle.sets",
    values: { count: sets, muscles: chosenPhrase(work, say) },
  });
}

/** Which of the muscles in `avoid` a routine still works, only as secondary; null for none. */
export function avoidedLine(
  muscles: RoutineMuscles,
  avoid: readonly string[],
  say: Say,
): string | null {
  const { secondary } = involvementIn(muscles, avoid);
  // A stretch doesn't work them.
  if (secondary.length === 0 || muscles.stretches) return null;
  return say({
    key: "modules.training.routines.byMuscle.secondarily",
    values: { muscles: phraseOf(secondary.map(muscleName)) },
  });
}

/** How `equipment` compares with the user's; null while theirs isn't known and it matters. */
export function shownStatus(
  equipment: Equipment,
  available: AvailableEquipment | undefined,
): EquipmentStatus | null {
  if (available === undefined && equipment.needs.length > 0) return null;
  return equipmentStatusOf(equipment, available ?? { kind: "none" });
}

export const STATUS_TEXT: Record<EquipmentStatus, TrainingText> = {
  [EquipmentStatus.NoEquipment]: { key: "modules.training.equipment.none" },
  [EquipmentStatus.Fits]: { key: "modules.training.fit.compatible" },
  [EquipmentStatus.AdditionalNeeded]: {
    key: "modules.training.routines.equipment.additionalNeeded",
  },
  [EquipmentStatus.NotFullySpecified]: {
    key: "modules.training.routines.equipment.notFullySpecified",
  },
  [EquipmentStatus.Needed]: { key: "modules.training.routines.equipment.needed" },
};

/** A need's alternatives, any of which will do: "Bench, adjustable bench or elevated surface". */
export function needText({ alternatives }: Need, say: Say): string {
  const names = alternatives.map(({ name }, index) => (index === 0 ? name : lowerFirst(name)));
  const last = names.at(-1) ?? "";
  if (names.length < 2) return last;
  return say({
    key: "modules.training.routines.equipment.either",
    values: { others: names.slice(0, -1).join(", "), last },
  });
}

/** Needs inside a sentence: "leg press machine and lat pulldown machine or cable station". */
export const needsPhrase = (needs: readonly Need[], say: Say): string =>
  phraseOf(needs.map((need) => needText(need, say)));

/** What opens under a row's equipment status: what is missing first, then the rest it needs. */
export function equipmentDetail(
  { needs, unspecified }: Equipment,
  available: AvailableEquipment,
  say: Say,
): { missing: string | null; rest: string } {
  const missing = needs.filter((need) => isMissing(need, available));
  const others = needs.filter((need) => !missing.includes(need));
  return {
    missing:
      missing.length === 0
        ? null
        : say({
            key: "modules.training.routines.equipment.missing",
            values: { equipment: needsPhrase(missing, say) },
          }),
    rest: [
      ...(others.length > 0 ? [listOf(others.map((need) => needText(need, say)))] : []),
      ...(unspecified.length > 0
        ? [say({ key: "modules.training.routines.equipment.someUnspecified" })]
        : []),
    ].join(". "),
  };
}

/**
 * What is said under a need on a routine's page: that it is missing and what it is for, or which
 * of its alternatives the user has. Null when neither is worth saying, or known.
 */
export function needNote(
  need: Equipment["needs"][number],
  available: AvailableEquipment | undefined,
  nameOf: (exerciseId: string) => string,
  say: Say,
): string | null {
  if (available === undefined) return null;
  if (isMissing(need, available)) {
    return say({
      key: "modules.training.routines.equipment.missingFor",
      values: { exercises: exercisesText(need.neededFor.map(nameOf)) },
    });
  }
  const held = heldOf(need, available);
  if (need.alternatives.length < 2 || held.length === 0) return null;
  return say({
    key: "modules.training.routines.equipment.has",
    values: { equipment: phraseOf(held.map(({ name }) => name)) },
  });
}
