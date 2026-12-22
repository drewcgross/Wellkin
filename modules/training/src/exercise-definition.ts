import { userText } from "@wellkin/core";
import { z } from "zod";
import {
  DistanceScale,
  Laterality,
  LoadBasis,
  RequirementKind,
} from "./vocabulary/exercise-terms.ts";
import { muscleGroupOf } from "./vocabulary/muscle-groups.ts";
import { DISTANCE_FIELD, LOAD_FIELD, performanceFieldOf } from "./vocabulary/performance-fields.ts";

// An exercise's definition as it is written: the input of the capabilities that create and edit
// one, and what the editor checks before sending. Shared by server and web; the capability's
// check is the one that counts. Rules that need stored vocabulary (activity categories, families,
// equipment) are the server's alone.

export const EXERCISE_NAME_MAX = 100;
export const ALTERNATE_NAMES_MAX = 10;
export const DESCRIPTION_MAX = 2000;
export const INSTRUCTIONS_MAX = 30;
export const STEP_MAX = 500;

/** The rules a definition can break, as `rule_violation` names them. */
export const ExerciseRule = {
  Required: "required",
  Unknown: "unknown",
  Retired: "retired",
  /** A muscle group listed as both primary and secondary. */
  Both: "both",
  /** An equipment item in more than one need. */
  Repeated: "repeated",
  /** A load basis with no load recorded. */
  WithoutLoad: "without_load",
  /** A distance scale with no distance recorded. */
  WithoutDistance: "without_distance",
  TooMany: "too_many",
} as const;
export type ExerciseRule = (typeof ExerciseRule)[keyof typeof ExerciseRule];

const lines = (max: number, each: number, what: string) =>
  z
    .array(userText({ max: each }))
    .max(max)
    .optional()
    .meta({
      description: `${what} Up to ${max}, each up to ${each} characters; blank ones dropped.`,
    });

/**
 * A whole definition: a field left out, null or blank takes its default (none, empty, unknown,
 * bilateral; total with load), so an edit sends every field it keeps.
 */
export const definitionFields = {
  name: userText({ max: EXERCISE_NAME_MAX }).meta({
    description: `Required; up to ${EXERCISE_NAME_MAX} characters.`,
  }),
  alternateNames: lines(ALTERNATE_NAMES_MAX, EXERCISE_NAME_MAX, "Other familiar names."),
  description: userText({ max: DESCRIPTION_MAX, multiLine: true })
    .nullable()
    .optional()
    .meta({ description: `What it is and why; up to ${DESCRIPTION_MAX} characters.` }),
  instructions: lines(INSTRUCTIONS_MAX, STEP_MAX, "The steps, in order."),
  activityCategoryId: z.uuid().nullable().optional().meta({
    description: "An activity category from getExerciseChoices; none when not specified.",
  }),
  familyId: z
    .uuid()
    .nullable()
    .optional()
    .meta({ description: "An exercise family from getExerciseChoices." }),
  muscleGroups: z
    .strictObject({ primary: z.array(z.string()), secondary: z.array(z.string()) })
    .optional()
    .meta({
      description:
        "Muscle group ids it is intended to work, each primary or secondary, never both. Both empty: no muscle information.",
    }),
  equipmentRequirement: z
    .discriminatedUnion("kind", [
      z.strictObject({ kind: z.literal(RequirementKind.Unknown) }),
      z.strictObject({ kind: z.literal(RequirementKind.None) }),
      z.strictObject({
        kind: z.literal(RequirementKind.Needs),
        needs: z.array(z.array(z.uuid()).min(1)).min(1),
      }),
    ])
    .optional()
    .meta({
      description:
        "unknown (not stated, the default), none (needs no equipment), or needs: every need must be met, each by any one of its equipment ids (from listEquipment); an item is in at most one need.",
    }),
  performanceFields: z.array(z.string()).optional().meta({
    description:
      "Performance field ids it can record: repetitions, load, assistance, setting, hold, duration, distance, reps-in-reserve.",
  }),
  laterality: z.enum(Laterality).optional().meta({ description: "Defaults to bilateral." }),
  loadBasis: z.enum(LoadBasis).nullable().optional().meta({
    description:
      "With the load field: what a load counts, total (the default) or per_implement. Without it, none.",
  }),
  distanceScale: z.enum(DistanceScale).nullable().optional().meta({
    description: "With the distance field: short (m, yd) or long (km, mi, the default).",
  }),
};

export const definitionInput = z.strictObject(definitionFields);
export type DefinitionInput = z.input<typeof definitionInput>;

export type RequirementDefinition =
  | { kind: typeof RequirementKind.Unknown | typeof RequirementKind.None }
  | { kind: typeof RequirementKind.Needs; needs: string[][] };

/** A definition with every default filled in, as it is stored. */
export interface ExerciseDefinition {
  /** Empty when none was given, which breaks `required`. */
  name: string;
  alternateNames: string[];
  description: string | null;
  instructions: string[];
  activityCategoryId: string | null;
  familyId: string | null;
  muscleGroups: { primary: string[]; secondary: string[] };
  equipmentRequirement: RequirementDefinition;
  performanceFields: string[];
  laterality: Laterality;
  /** Null exactly when no load is recorded. */
  loadBasis: LoadBasis | null;
  distanceScale: DistanceScale | null;
}

const present = (items: readonly (string | undefined)[] | undefined): string[] =>
  (items ?? []).filter((item): item is string => item !== undefined);
const unique = (items: readonly string[]) => [...new Set(items)];

/**
 * `parsed` with its defaults: repeated ids once, a load counted as a total and a distance shown
 * long unless said.
 */
export function definitionOf(parsed: z.output<typeof definitionInput>): ExerciseDefinition {
  const fields = unique(parsed.performanceFields ?? []);
  return {
    name: parsed.name ?? "",
    alternateNames: present(parsed.alternateNames),
    description: parsed.description ?? null,
    instructions: present(parsed.instructions),
    activityCategoryId: parsed.activityCategoryId ?? null,
    familyId: parsed.familyId ?? null,
    muscleGroups: {
      primary: unique(parsed.muscleGroups?.primary ?? []),
      secondary: unique(parsed.muscleGroups?.secondary ?? []),
    },
    equipmentRequirement:
      parsed.equipmentRequirement?.kind === RequirementKind.Needs
        ? {
            kind: RequirementKind.Needs,
            needs: parsed.equipmentRequirement.needs.map(unique),
          }
        : { kind: parsed.equipmentRequirement?.kind ?? RequirementKind.Unknown },
    performanceFields: fields,
    laterality: parsed.laterality ?? Laterality.Bilateral,
    loadBasis: fields.includes(LOAD_FIELD)
      ? (parsed.loadBasis ?? LoadBasis.Total)
      : (parsed.loadBasis ?? null),
    distanceScale: fields.includes(DISTANCE_FIELD)
      ? (parsed.distanceScale ?? DistanceScale.Long)
      : (parsed.distanceScale ?? null),
  };
}

export interface Violation {
  field: string;
  rule: ExerciseRule;
}

/** What the exercise names already, so a retired item it keeps is allowed. */
export interface Kept {
  muscleGroups: readonly string[];
  performanceFields: readonly string[];
}

export const NOTHING_KEPT: Kept = { muscleGroups: [], performanceFields: [] };

/** The rule a code vocabulary id breaks, if any: unknown, or retired and not already kept. */
function codeViolation(
  item: { retired: boolean } | undefined,
  id: string,
  kept: readonly string[],
): ExerciseRule | undefined {
  if (item === undefined) return ExerciseRule.Unknown;
  return item.retired && !kept.includes(id) ? ExerciseRule.Retired : undefined;
}

/**
 * Every rule `definition` breaks that needs no stored vocabulary, one per field, in field order;
 * empty when it may be stored. `kept` is what the exercise names already.
 */
export function definitionViolations(definition: ExerciseDefinition, kept: Kept): Violation[] {
  const violations: Violation[] = [];
  const add = (field: string, rule: ExerciseRule | undefined) => {
    if (rule !== undefined && !violations.some((violation) => violation.field === field)) {
      violations.push({ field, rule });
    }
  };
  if (definition.name === "") add("name", ExerciseRule.Required);
  const { primary, secondary } = definition.muscleGroups;
  for (const id of [...primary, ...secondary]) {
    add("muscleGroups", codeViolation(muscleGroupOf(id), id, kept.muscleGroups));
  }
  if (primary.some((id) => secondary.includes(id))) add("muscleGroups", ExerciseRule.Both);
  const requirement = definition.equipmentRequirement;
  if (requirement.kind === RequirementKind.Needs) {
    const items = requirement.needs.flat();
    if (new Set(items).size !== items.length) {
      add("equipmentRequirement", ExerciseRule.Repeated);
    }
  }
  for (const id of definition.performanceFields) {
    add("performanceFields", codeViolation(performanceFieldOf(id), id, kept.performanceFields));
  }
  if (definition.loadBasis !== null && !definition.performanceFields.includes(LOAD_FIELD)) {
    add("loadBasis", ExerciseRule.WithoutLoad);
  }
  if (definition.distanceScale !== null && !definition.performanceFields.includes(DISTANCE_FIELD)) {
    add("distanceScale", ExerciseRule.WithoutDistance);
  }
  return violations;
}

/**
 * The rules only a system exercise keeps, as the library groups it and Fits my equipment decides
 * on it: it states its activity category, and whether it needs equipment (none, or needs).
 */
export function systemViolations(definition: ExerciseDefinition): Violation[] {
  return [
    ...(definition.activityCategoryId === null
      ? [{ field: "activityCategoryId", rule: ExerciseRule.Required }]
      : []),
    ...(definition.equipmentRequirement.kind === RequirementKind.Unknown
      ? [{ field: "equipmentRequirement", rule: ExerciseRule.Required }]
      : []),
  ];
}
