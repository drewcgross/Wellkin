import { StepKind } from "../../../routine/routine-document.ts";
import { hasOwnSets } from "../../../routine/set-summary.ts";
import type { TargetField } from "../../../routine/targets.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { fieldsFor } from "./set-aim.ts";
import type { DraftExercise, DraftSet, DraftStep } from "./draft-steps.ts";

// Text typed into a field that can't be used is kept in the draft under the field's name, so it
// outlives a closed step and a removal undone. A field is named `<step or set id>.<part>`, as the
// server names what breaks a rule. Fields edited for every set at once go by the first set's name.

export const setsField = (step: Pick<DraftExercise, "id">) => `${step.id}.sets`;
export const targetFieldName = (setId: string, field: TargetField) => `${setId}.targets.${field}`;
export const recoveryField = (setId: string) => `${setId}.recovery`;
export const aimField = (setId: string) => `${setId}.aim`;
export const timeField = (stepId: string) => `${stepId}.time`;
export const instructionField = (stepId: string) => `${stepId}.text`;
export const noteField = (id: string) => `${id}.note`;

/** What a field's name says it belongs to, and which part of it. */
export function partsOf(field: string): { id: string; part: string } {
  const [id = "", ...rest] = field.split(".");
  return { id, part: rest.join(".") };
}

/** Keeps `text` as typed in `field`, or with `null` forgets it. */
export function keepText(draft: RoutineDraft, field: string, text: string | null): RoutineDraft {
  if ((draft.unusable[field] ?? null) === text) return draft;
  const { [field]: _, ...rest } = draft.unusable;
  return { ...draft, unusable: text === null ? rest : { ...rest, [field]: text } };
}

/** The aim last chosen for a set, else for its step's sets together. */
export const chosenAim = (
  step: Pick<DraftExercise, "id">,
  set: Pick<DraftSet, "id">,
  aims: RoutineDraft["aims"],
) => aims[set.id] ?? aims[step.id];

/** The text fields of the set at `index` of `step`. */
function fieldsOfSet(
  step: DraftExercise,
  set: DraftSet,
  index: number,
  aims: RoutineDraft["aims"],
): string[] {
  const targets = fieldsFor(set, step.meaning.performanceFields, chosenAim(step, set, aims));
  return [
    ...targets.map((field) => targetFieldName(set.id, field)),
    ...(index < step.sets.length - 1 ? [recoveryField(set.id)] : []),
  ];
}

const fieldsOfStep = (step: DraftStep, aims: RoutineDraft["aims"]): string[] =>
  step.kind === StepKind.Exercise
    ? [setsField(step), ...step.sets.flatMap((set, index) => fieldsOfSet(step, set, index, aims))]
    : step.kind === StepKind.Series || step.kind === StepKind.Instruction
      ? []
      : [timeField(step.id)];

/** `draft` without the text of fields that are no longer there: their set went, or its aim. */
export function withoutLostFields(draft: RoutineDraft): RoutineDraft {
  const kept = Object.entries(draft.unusable);
  if (kept.length === 0) return draft;
  const fields = new Set(draft.steps.flatMap((step) => fieldsOfStep(step, draft.aims)));
  const still = kept.filter(([field]) => fields.has(field));
  return still.length === kept.length ? draft : { ...draft, unusable: Object.fromEntries(still) };
}

/** Whether `step`'s sets have to be edited one by one: they differ, or a later one needs fixing. */
export const areSetsOwn = (step: DraftExercise, unusable: RoutineDraft["unusable"]): boolean =>
  hasOwnSets(step) ||
  step.sets
    .slice(1)
    .some(({ id }) => Object.keys(unusable).some((field) => field.startsWith(`${id}.`)));
