import { StepKind } from "../../../routine/routine-document.ts";
import type { DraftAny, DraftSeries, DraftStep } from "./draft-steps.ts";
import type { RoutineDraft } from "./routine-draft.ts";

// Where a step stands: in the routine, or in one of its series.

type Steps = Pick<RoutineDraft, "steps">;

/** Every step, each series before the steps in it. */
export const everyStep = (steps: readonly DraftStep[]): DraftAny[] =>
  steps.flatMap<DraftAny>((step) =>
    step.kind === StepKind.Series ? [step, ...step.steps] : [step],
  );

/** The step `id`, in a series or not. */
export const findStep = ({ steps }: Steps, id: string): DraftAny | undefined =>
  everyStep(steps).find((step) => step.id === id);

const isSeries = (step: DraftStep): step is DraftSeries => step.kind === StepKind.Series;

export const seriesIn = ({ steps }: Steps): DraftSeries[] => steps.filter(isSeries);

/** The series the step `id` is in, if any. */
export const seriesHolding = (draft: Steps, id: string): DraftSeries | undefined =>
  seriesIn(draft).find(({ steps }) => steps.some((member) => member.id === id));

/** The steps the step `id` stands among, itself too. */
export const besideStep = (draft: Steps, id: string): readonly DraftAny[] =>
  seriesHolding(draft, id)?.steps ?? draft.steps;

type ChangeSteps = <Step extends DraftAny>(steps: readonly Step[]) => Step[];

/** Changes the steps the step `id` stands among. */
export function changeBeside(draft: RoutineDraft, id: string, change: ChangeSteps): RoutineDraft {
  const series = seriesHolding(draft, id);
  return series === undefined
    ? { ...draft, steps: change(draft.steps) }
    : replaceStep(draft, id, { ...series, steps: change(series.steps) });
}

/** Puts `next` in place of the step `id`, or of the series that holds it. */
export function replaceStep(
  draft: RoutineDraft,
  id: string,
  ...next: readonly DraftStep[]
): RoutineDraft {
  const place = seriesHolding(draft, id)?.id ?? id;
  return {
    ...draft,
    steps: draft.steps.flatMap((step) => (step.id === place ? next : [step])),
  };
}
