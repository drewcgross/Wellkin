import {
  type FieldErrorMessages,
  type FieldErrors,
  fieldErrorsFromFailure,
  fieldErrorsFromIssues,
  type FieldIssue,
} from "@wellkin/core/web";
import { z } from "zod";
import {
  type DefinitionInput,
  definitionInput,
  definitionOf,
  definitionViolations,
  ExerciseRule,
  type Kept,
  systemViolations,
} from "../exercise-definition.ts";
import {
  DistanceScale,
  Laterality,
  LoadBasis,
  RequirementKind,
} from "../vocabulary/exercise-terms.ts";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import { DISTANCE_FIELD, inCatalogueOrder, LOAD_FIELD } from "../vocabulary/performance-fields.ts";
import type { Choices, Exercise } from "./exercises-query.ts";
import type { TrainingText } from "./training-text.ts";

// The exercise editor's form state, how it starts from an exercise, and what it sends.

type Item = Choices["equipment"][number];

export type MuscleRole = "primary" | "secondary";

/** The editor's fields as typed: a list is one line per item, an unset choice is empty. */
export interface ExerciseDraft {
  name: string;
  alternateNames: string;
  description: string;
  instructions: string;
  activityCategoryId: string;
  familyId: string;
  /** By muscle group id; a group not worked is absent. */
  muscles: Readonly<Record<string, MuscleRole>>;
  requirement: RequirementKind;
  /** With `needs`: each need's equipment ids, possibly none chosen yet. */
  needs: readonly (readonly string[])[];
  performanceFields: readonly string[];
  laterality: Laterality;
  /** Kept while load is unticked, so ticking it again brings it back; sent only with load. */
  loadBasis: LoadBasis;
  /** Kept while distance is unticked; sent only with distance. */
  distanceScale: DistanceScale;
}

/** A new exercise: nothing but defaults, its equipment not specified. */
export const EMPTY_DRAFT: ExerciseDraft = {
  name: "",
  alternateNames: "",
  description: "",
  instructions: "",
  activityCategoryId: "",
  familyId: "",
  muscles: {},
  requirement: RequirementKind.Unknown,
  needs: [[]],
  performanceFields: [],
  laterality: Laterality.Bilateral,
  loadBasis: LoadBasis.Total,
  distanceScale: DistanceScale.Long,
};

/** `exercise` as the editor opens it. */
export function draftOf(exercise: Exercise): ExerciseDraft {
  const requirement = exercise.equipmentRequirement;
  return {
    name: exercise.name,
    alternateNames: exercise.alternateNames.join("\n"),
    description: exercise.description ?? "",
    instructions: exercise.instructions.join("\n"),
    activityCategoryId: exercise.activityCategory?.id ?? "",
    familyId: exercise.family?.id ?? "",
    muscles: Object.fromEntries([
      ...exercise.muscleGroups.primary.map((id) => [id, "primary"] as const),
      ...exercise.muscleGroups.secondary.map((id) => [id, "secondary"] as const),
    ]),
    requirement: requirement.kind,
    needs:
      requirement.kind === RequirementKind.Needs
        ? requirement.needs.map((need) => need.map(({ id }) => id))
        : [[]],
    performanceFields: exercise.performanceFields,
    laterality: exercise.laterality,
    loadBasis: exercise.loadBasis ?? LoadBasis.Total,
    distanceScale: exercise.distanceScale ?? DistanceScale.Long,
  };
}

const lines = (text: string) => text.split("\n");
const musclesIn = (draft: ExerciseDraft, role: MuscleRole) =>
  MUSCLE_GROUPS.map(({ id }): string => id).filter((id) => draft.muscles[id] === role);
const chosenNeeds = (draft: ExerciseDraft) =>
  draft.needs.map((need) => [...need]).filter((need) => need.length > 0);

/** A whole definition, every field given. */
export type DraftInput = { [K in keyof DefinitionInput]-?: Exclude<DefinitionInput[K], undefined> };

/** What `draft` sends: the whole definition, with what only matters alongside a field left out. */
export function inputOf(draft: ExerciseDraft): DraftInput {
  const fields = inCatalogueOrder(draft.performanceFields);
  return {
    name: draft.name,
    alternateNames: lines(draft.alternateNames),
    description: draft.description,
    instructions: lines(draft.instructions),
    activityCategoryId: draft.activityCategoryId === "" ? null : draft.activityCategoryId,
    familyId: draft.familyId === "" ? null : draft.familyId,
    muscleGroups: {
      primary: musclesIn(draft, "primary"),
      secondary: musclesIn(draft, "secondary"),
    },
    equipmentRequirement:
      draft.requirement === RequirementKind.Needs
        ? { kind: RequirementKind.Needs, needs: chosenNeeds(draft) }
        : { kind: draft.requirement },
    performanceFields: fields,
    laterality: draft.laterality,
    loadBasis: fields.includes(LOAD_FIELD) ? draft.loadBasis : null,
    distanceScale: fields.includes(DISTANCE_FIELD) ? draft.distanceScale : null,
  };
}

/** Whether two drafts send the same definition: what the user can't see doesn't count. */
export const sameDraft = (a: ExerciseDraft, b: ExerciseDraft) =>
  JSON.stringify(inputOf(a)) === JSON.stringify(inputOf(b));

/**
 * `draft`, begun from `initial`, brought up to `reloaded`, a newer version of the exercise: a field
 * the user changed keeps their value, the rest follow the newer version.
 */
export function rebased(
  draft: ExerciseDraft,
  initial: ExerciseDraft,
  reloaded: ExerciseDraft,
): ExerciseDraft {
  const field = <K extends keyof ExerciseDraft>(key: K): ExerciseDraft[K] =>
    JSON.stringify(draft[key]) === JSON.stringify(initial[key]) ? reloaded[key] : draft[key];
  return {
    name: field("name"),
    alternateNames: field("alternateNames"),
    description: field("description"),
    instructions: field("instructions"),
    activityCategoryId: field("activityCategoryId"),
    familyId: field("familyId"),
    muscles: field("muscles"),
    requirement: field("requirement"),
    needs: field("needs"),
    performanceFields: field("performanceFields"),
    laterality: field("laterality"),
    loadBasis: field("loadBasis"),
    distanceScale: field("distanceScale"),
  };
}

/** What the exercise names already, which it may keep even once retired. */
export const keptOf = (exercise: Exercise | null): Kept => ({
  muscleGroups: exercise
    ? [...exercise.muscleGroups.primary, ...exercise.muscleGroups.secondary]
    : [],
  performanceFields: exercise?.performanceFields ?? [],
});

/** `offered`, then whichever of `named` it lacks. */
const withKept = (offered: readonly Item[], named: readonly (Item | null)[]) => [
  ...offered,
  ...named.filter(
    (item): item is Item => item !== null && !offered.some(({ id }) => id === item.id),
  ),
];

/** The choices the editor offers: the current ones, plus any retired item `exercise` names. */
export function choicesFor(choices: Choices, exercise: Exercise | null): Choices {
  const requirement = exercise?.equipmentRequirement;
  return {
    activityCategories: withKept(choices.activityCategories, [exercise?.activityCategory ?? null]),
    families: withKept(choices.families, [exercise?.family ?? null]),
    equipment: withKept(
      choices.equipment,
      requirement?.kind === RequirementKind.Needs ? requirement.needs.flat() : [],
    ),
  };
}

const hiddenCharacters: TrainingText = { key: "modules.training.editor.error.hiddenCharacters" };
const retired: TrainingText = { key: "modules.training.editor.error.retired" };
const tooManyLines: TrainingText = { key: "modules.training.editor.error.tooManyLines" };

/** What each field's broken rule says: by Zod issue code, or by the capability's rule. */
export const errorMessages: FieldErrorMessages = {
  name: {
    [ExerciseRule.Required]: { key: "modules.training.editor.error.nameRequired" },
    too_big: { key: "modules.training.editor.error.nameTooLong" },
    custom: hiddenCharacters,
  },
  alternateNames: {
    too_big: { key: "modules.training.editor.error.lineTooLong" },
    [ExerciseRule.TooMany]: tooManyLines,
    custom: hiddenCharacters,
  },
  description: {
    too_big: { key: "modules.training.editor.error.descriptionTooLong" },
    custom: hiddenCharacters,
  },
  instructions: {
    too_big: { key: "modules.training.editor.error.stepTooLong" },
    [ExerciseRule.TooMany]: tooManyLines,
    custom: hiddenCharacters,
  },
  activityCategoryId: {
    [ExerciseRule.Retired]: retired,
    [ExerciseRule.Required]: { key: "modules.training.editor.error.activityRequired" },
  },
  familyId: { [ExerciseRule.Retired]: retired },
  equipmentRequirement: {
    [ExerciseRule.Retired]: retired,
    [ExerciseRule.Required]: { key: "modules.training.editor.error.equipmentRequired" },
    too_small: { key: "modules.training.editor.error.needsEmpty" },
  },
  muscleGroups: { [ExerciseRule.Retired]: retired },
  performanceFields: { [ExerciseRule.Retired]: retired },
};

const LISTS: readonly PropertyKey[] = ["alternateNames", "instructions"];

/**
 * `issues` as the editor's fields have them: an issue on one line of a list (`instructions.3`)
 * or deep in the equipment requirement is its field's, and a list too long is `too_many`.
 */
const editorIssues = (issues: readonly FieldIssue[]): FieldIssue[] =>
  issues.map(({ code, path: [field = "", line] }) => ({
    code:
      LISTS.includes(field) && line === undefined && code === "too_big"
        ? ExerciseRule.TooMany
        : code,
    path: [field],
  }));

// The issue fields the dispatcher keeps in `invalid_input` details.
const issueDetails = z.object({
  issues: z.array(z.object({ code: z.string(), path: z.array(z.union([z.string(), z.number()])) })),
});

/** A refused save's errors by the editor's field; none when it isn't about the fields. */
export function failureErrors(failure: {
  code: string;
  message: string;
  details?: unknown;
}): FieldErrors {
  const details = issueDetails.safeParse(failure.details);
  return fieldErrorsFromFailure(
    details.success
      ? { ...failure, details: { issues: editorIssues(details.data.issues) } }
      : failure,
    errorMessages,
  );
}

/**
 * The definition to send, checked by the capability's own rules first so most mistakes show on
 * their field at once. `kept` is what the exercise names already. A `system` exercise also keeps
 * the rules only system exercises have.
 */
export function checkDraft(
  draft: ExerciseDraft,
  kept: Kept,
  { system = false }: { system?: boolean } = {},
): { input: DraftInput } | { errors: FieldErrors } {
  const input = inputOf(draft);
  const parsed = definitionInput.safeParse(input);
  if (!parsed.success) {
    return { errors: fieldErrorsFromIssues(editorIssues(parsed.error.issues), errorMessages) };
  }
  const definition = definitionOf(parsed.data);
  const violations = [
    ...definitionViolations(definition, kept),
    ...(system ? systemViolations(definition) : []),
  ];
  if (violations.length > 0) {
    const errors: Record<string, FieldErrors[string]> = {};
    for (const { field, rule } of violations) {
      if (errors[field] !== undefined) continue;
      errors[field] = errorMessages[field]?.[rule] ?? { key: "core.fieldErrors.ruleViolation" };
    }
    return { errors };
  }
  return { input };
}
