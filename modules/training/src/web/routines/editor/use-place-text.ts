import { isNumbered } from "../../../routine/routine-readiness.ts";
import { useTrainingText } from "../../training-text.ts";
import type { DraftAny } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { type Destination, seriesAt } from "./step-operations.ts";
import { findStep, seriesHolding } from "./step-places.ts";
import { numbered } from "../step-letters.ts";

/**
 * Names a step as it reads in `draft`, with its number when it has one: "#1 - Superset", or
 * "#1b - Pull-up" in it.
 */
export function useStepName(): (draft: Pick<RoutineDraft, "steps">, step: DraftAny) => string {
  const say = useTrainingText();
  const { nameOf } = useEditor();
  return (draft, step) => {
    const name = nameOf(step);
    const number = numberOf(draft, step);
    return number === ""
      ? name
      : say({
          key: "modules.training.routines.editor.library.after",
          values: { number, name },
        });
  };
}

/** The number `step` shows in `draft`: "2", or "2a" in a series; none for a warm-up or a rest. */
function numberOf(draft: Pick<RoutineDraft, "steps">, { id }: DraftAny): string {
  const series = seriesHolding(draft, id);
  const at = draft.steps.findIndex((step) => step.id === (series?.id ?? id));
  const own = draft.steps[at];
  if (own === undefined || !isNumbered(own)) return "";
  const number = draft.steps.slice(0, at + 1).filter(isNumbered).length;
  if (series === undefined) return String(number);
  return numbered(series.steps, number).find(({ member }) => member.id === id)?.label ?? "";
}

/** How an exercise stands to the place named: put into it, after it, or in its stead. */
type Beside = "in" | "after" | "instead";

/** Where the library adds an exercise, in words: the end, a series, or a step. */
export function usePlaceText(destination: Destination): {
  isEnd: boolean;
  beside: Beside;
  place: string;
} {
  const say = useTrainingText();
  const { draft } = useEditor();
  const stepName = useStepName();
  const step = destination.kind === "replace" ? findStep(draft, destination.stepId) : undefined;
  if (step !== undefined) {
    return { isEnd: false, beside: "instead", place: stepName(draft, step) };
  }
  const series = seriesAt(draft, destination);
  if (series !== undefined) return { isEnd: false, beside: "in", place: stepName(draft, series) };
  const before =
    destination.kind === "after"
      ? draft.steps.find(({ id }) => id === destination.stepId)
      : undefined;
  return before === undefined
    ? {
        isEnd: true,
        beside: "in",
        place: say({ key: "modules.training.routines.editor.library.end" }),
      }
    : { isEnd: false, beside: "after", place: stepName(draft, before) };
}
