import { StepKind } from "../../../routine/routine-document.ts";
import { hasOwnSets } from "../../../routine/set-summary.ts";
import type { TargetField } from "../../../routine/targets.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { fieldsFor, isOneEffort } from "./set-aim.ts";
import type { DraftExercise, DraftSet, DraftStep } from "./draft-steps.ts";
import { roundsAsSets } from "./series-rounds.ts";

// Text typed into a field that can't be used is kept in the draft under the field's name, so it
// outlives a closed step and a removal undone. A field is named `<step or set id>.<part>`, as the
// server names what breaks a rule. Fields edited for every set at once go by the first set's name.
// In a series the exercise's rounds are its sets: `<exercise id>.rounds.<index>.targets.<field>`.

export const setsField = (step: Pick<DraftExercise, "id">) => `${step.id}.sets`;
export const targetFieldName = (setId: string, field: TargetField) => `${setId}.targets.${field}`;
export const recoveryField = (setId: string) => `${setId}.recovery`;
export const aimField = (setId: string) => `${setId}.aim`;
export const timeField = (stepId: string) => `${stepId}.time`;
export const instructionField = (stepId: string) => `${stepId}.text`;
export const roundsField = (seriesId: string) => `${seriesId}.rounds`;
/** What adds an exercise to a series. */
export const addToSeriesField = (seriesId: string) => `${seriesId}.steps`;
export const noteField = (id: string) => `${id}.note`;
/** The note on the recovery after a set, between a step's sets by the first's id, or in a series. */
export const recoveryNoteField = (id: string) => noteField(recoveryField(id));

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

/** Whether `change` takes away a field with text in it. */
export function losesText(
  draft: RoutineDraft,
  change: (draft: RoutineDraft) => RoutineDraft,
): boolean {
  const { unusable } = withoutLostFields(change(draft));
  return Object.keys(draft.unusable).some((field) => !(field in unusable));
}

/** Whether a kept name is of the step, set or round `id`, or a field of it. */
export const isOf = (name: string, id: string) => name === id || name.startsWith(`${id}.`);

/** `draft` with what was typed and chosen for each source kept for its copy too. */
export function withCopied(
  draft: RoutineDraft,
  copies: readonly (readonly [source: string, copy: string])[],
): RoutineDraft {
  const copied = <Value>(kept: Readonly<Record<string, Value>>) => ({
    ...kept,
    ...Object.fromEntries(
      Object.entries(kept).flatMap(([name, value]) =>
        copies
          .filter(([source]) => isOf(name, source))
          .map(([source, copy]) => [copy + name.slice(source.length), value]),
      ),
    ),
  });
  return { ...draft, unusable: copied(draft.unusable), aims: copied(draft.aims) };
}

/** The aim last chosen for a set, else for its step's sets together. */
export const chosenAim = (
  step: Pick<DraftExercise, "id">,
  set: Pick<DraftSet, "id">,
  aims: RoutineDraft["aims"],
) => aims[set.id] ?? aims[step.id];

/** The fields of the targets of `step`'s sets, or of a series exercise's rounds. */
const targetFieldsOf = (step: DraftExercise, aims: RoutineDraft["aims"]): string[] =>
  step.sets.flatMap((set) => targetFieldsOfSet(step, set, aims));

function targetFieldsOfSet(
  step: DraftExercise,
  set: DraftSet,
  aims: RoutineDraft["aims"],
): string[] {
  const targets = fieldsFor(set, step.meaning.performanceFields, chosenAim(step, set, aims));
  return targets.map((field) => targetFieldName(set.id, field));
}

/** The text fields of `step`: only those the page has for it, or text would block a save unseen. */
function fieldsOfStep(step: DraftStep, { aims, unusable }: RoutineDraft): string[] {
  if (step.kind === StepKind.Exercise) {
    // The number of sets has a field only while they are edited together.
    const hasCount = !isOneEffort(step) && !areSetsOwn(step, unusable);
    return [
      ...(hasCount ? [setsField(step)] : []),
      ...targetFieldsOf(step, aims),
      ...step.sets.slice(0, -1).map(({ id }) => recoveryField(id)),
    ];
  }
  if (step.kind !== StepKind.Series) {
    return step.kind === StepKind.Instruction ? [] : [timeField(step.id)];
  }
  const inSeries = step.steps.flatMap((member) =>
    member.kind === StepKind.Exercise
      ? targetFieldsOf(roundsAsSets(member, step.rounds), aims)
      : member.kind === StepKind.Rest
        ? [timeField(member.id)]
        : [],
  );
  return [roundsField(step.id), recoveryField(step.id), ...inSeries];
}

/**
 * `draft` without the text of fields that are no longer there: their set went, or its aim, or
 * where they stood. An aim chosen for a round goes with it too, as a later round takes its name.
 */
export function withoutLostFields(draft: RoutineDraft): RoutineDraft {
  const ids = new Set(draft.steps.flatMap(namesIn));
  const aims = only(draft.aims, (id) => ids.has(id));
  const held = aims === draft.aims ? draft : { ...draft, aims };
  if (Object.keys(draft.unusable).length === 0) return held;
  const fields = new Set(held.steps.flatMap((step) => fieldsOfStep(step, held)));
  const unusable = only(held.unusable, (field) => fields.has(field));
  return unusable === held.unusable ? held : { ...held, unusable };
}

/** The names an aim can be kept under in `step`: its exercises' and their sets' or rounds'. */
function namesIn(step: DraftStep): string[] {
  if (step.kind === StepKind.Exercise) return [step.id, ...step.sets.map(({ id }) => id)];
  if (step.kind !== StepKind.Series) return [];
  return step.steps.flatMap((member) =>
    member.kind === StepKind.Exercise
      ? [member.id, ...roundsAsSets(member, step.rounds).sets.map(({ id }) => id)]
      : [],
  );
}

/** The entries of `kept` whose name `stays`; `kept` itself when all do. */
function only<Value>(
  kept: Readonly<Record<string, Value>>,
  stays: (name: string) => boolean,
): Readonly<Record<string, Value>> {
  const entries = Object.entries(kept);
  const still = entries.filter(([name]) => stays(name));
  return still.length === entries.length ? kept : Object.fromEntries(still);
}

/** Whether `step`'s sets have to be edited one by one: they differ, or a later one needs fixing. */
export const areSetsOwn = (step: DraftExercise, unusable: RoutineDraft["unusable"]): boolean =>
  hasOwnSets(step) ||
  step.sets
    .slice(1)
    .some(({ id }) => Object.keys(unusable).some((field) => field.startsWith(`${id}.`)));
