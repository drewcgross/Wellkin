import {
  LONG_NOTE_MAX,
  NOTE_MAX,
  ROUTINE_DESCRIPTION_MAX,
  ROUTINE_NAME_MAX,
  StepKind,
} from "../../../routine/routine-document.ts";
import { recoveryAfter } from "../../../routine/set-summary.ts";
import { type RoutineRule, stepViolations } from "../../../routine/routine-rules.ts";
import { isTooLong } from "../too-long.ts";
import { ROUTINE_NAME } from "../field-anchor.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { instructionField, noteField, partsOf, recoveryNoteField } from "./unusable-text.ts";
import type { DraftAny } from "./draft-steps.ts";
import { tooMuchIn } from "./routine-room.ts";
import { roundId } from "./series-rounds.ts";
import { withStatedRecoveries } from "./stated-recovery.ts";
import { everyStep } from "./step-places.ts";

// The values of a draft that can't be saved. A target or a time not stated is never one.

/** A value to put right before the routine can be saved. */
export interface ToFix {
  field: string;
  /** The step it is in, in a series or not, or null for the routine's own. */
  step: DraftAny | null;
}

const holds = (step: DraftAny, id: string): boolean =>
  step.id === id || ("sets" in step && step.sets.some((set) => set.id === id));

/** The rules the values the page shows break, by field; typed text that can't be used is not among them. */
export function brokenRules({ steps }: Pick<RoutineDraft, "steps">): Map<string, RoutineRule> {
  const inSeries = new Set(
    steps.flatMap((step) => (step.kind === StepKind.Series ? step.steps.map(({ id }) => id) : [])),
  );
  return new Map(
    stepViolations(withStatedRecoveries(steps)).map(({ field, rule }) => [
      asRoundField(field, inSeries),
      rule,
    ]),
  );
}

/** A series exercise's target as its field is named: one for every round is in the first's. */
function asRoundField(field: string, inSeries: ReadonlySet<string>): string {
  const { id, part } = partsOf(field);
  if (!inSeries.has(id)) return field;
  const [, index, target] = /^(?:rounds\.(\d+)|targets)\.(.+)$/u.exec(part) ?? [];
  return target === undefined ? field : `${roundId(id, Number(index ?? 0))}.targets.${target}`;
}

/** The note on each recovery of a step, by the set it follows or the series it is in. */
function recoveriesOf(step: DraftAny): { id: string; note: string | null }[] {
  if (step.kind === StepKind.Series) return [{ id: step.id, note: step.recovery?.note ?? null }];
  if (!("sets" in step)) return [];
  return step.sets.map(({ id }, index) => ({ id, note: recoveryAfter(step, index)?.note ?? null }));
}

/** The texts written in a step, not those in a series' steps, with how long each may be. */
function textsOf(step: DraftAny): { field: string; text: string | null; max: number }[] {
  if (step.kind === StepKind.Instruction) {
    return [{ field: instructionField(step.id), text: step.text, max: LONG_NOTE_MAX }];
  }
  const noted = "sets" in step ? [step, ...step.sets] : [step];
  return [
    ...noted.map(({ id, note }) => ({ field: noteField(id), text: note, max: NOTE_MAX })),
    ...recoveriesOf(step).map(({ id, note }) => ({
      field: recoveryNoteField(id),
      text: note,
      max: NOTE_MAX,
    })),
  ];
}

const tooLongTexts = (step: DraftAny): string[] =>
  textsOf(step)
    .filter(({ text, max }) => text !== null && isTooLong(text, max))
    .map(({ field }) => field);

/** The routine's own texts, with how long each may be. */
const TEXT_LIMITS = [
  ["name", ROUTINE_NAME_MAX],
  ["description", ROUTINE_DESCRIPTION_MAX],
  ["note", LONG_NOTE_MAX],
] as const;

/** The values of `draft` that can't be saved, in the order they stand on the page. */
export function toFix(draft: RoutineDraft): ToFix[] {
  const broken = brokenRules(draft);
  const fields = [...Object.keys(draft.unusable), ...broken.keys()];
  const texts = TEXT_LIMITS.filter(([text, max]) => isTooLong(draft[text], max)).map(
    ([text]): ToFix => ({ field: text, step: null }),
  );
  const inSteps = everyStep(draft.steps).flatMap((step) =>
    [...fields, ...tooLongTexts(step)]
      .filter((field) => holds(step, partsOf(field).id))
      .map((field): ToFix => ({ field, step })),
  );
  return [...texts, ...inSteps];
}

/**
 * The first field that stops `draft` being saved, or null when it can be. Too much for one routine
 * is put right from its last step.
 */
export function blockedBy(draft: RoutineDraft): string | null {
  if (draft.name.trim() === "") return ROUTINE_NAME;
  const [first] = toFix(draft);
  if (first !== undefined) return first.field;
  return tooMuchIn(draft).length > 0 ? (draft.steps.at(-1)?.id ?? null) : null;
}
