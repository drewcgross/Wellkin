import { PillToggle } from "@wellkin/core/web";
import { type FocusEvent, type ReactNode, useRef, useState } from "react";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { type Editor, useEditor } from "./editor-context.ts";
import { Aim, aimsFor, FIELD_OF, isGoneBy, onlyGoesBy } from "./set-aim.ts";
import { aimAt, setAim, TARGET_LABEL } from "./target-fields.tsx";
import { targetFieldName } from "./unusable-text.ts";

// Whether cardio goes by distance or duration. The choice shows in the step only while the chosen
// value is empty; from then on it is in the step's menu.

const GO_BY = { key: "modules.training.routines.editor.goBy" } as const satisfies TrainingText;

/** What the sets of `step`, edited together, go by, and what else they could; null for no choice. */
export function goByOf(editor: Editor, step: DraftExercise) {
  const { performanceFields } = step.meaning;
  const [first] = step.sets;
  if (first === undefined || !onlyGoesBy(performanceFields)) return null;
  const aim = setAim(editor, step, first);
  const other = aimsFor(performanceFields).find((each) => each !== aim);
  if (!isGoneBy(aim) || other === undefined || !isGoneBy(other)) return null;
  const isEmpty =
    first.targets[FIELD_OF[aim]] === undefined &&
    editor.draft.unusable[targetFieldName(first.id, FIELD_OF[aim])] === undefined;
  return { aim, other, isEmpty };
}

/** The choice, over the step's fields (`children`), while the value it chose is empty. */
export function GoBy({ step, children }: { step: DraftExercise; children: ReactNode }) {
  const say = useTrainingText();
  const editor = useEditor();
  const toggle = useRef<HTMLDivElement>(null);
  // A value typed takes the choice away, but not while focus is on it or going to it.
  const [isHeld, setHeld] = useState(false);
  const hold = ({ relatedTarget }: FocusEvent) =>
    setHeld(relatedTarget instanceof Node && toggle.current?.contains(relatedTarget) === true);
  const [first] = step.sets;
  const goBy = goByOf(editor, step);
  return (
    <div className="contents" onBlur={hold}>
      {goBy && first && (goBy.isEmpty || isHeld) && (
        <div ref={toggle} className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span aria-hidden className="text-sm font-semibold">
            {say(GO_BY)}
          </span>
          <PillToggle
            label={GO_BY}
            options={[Aim.Distance, Aim.Duration].map((value) => ({
              value,
              label: TARGET_LABEL[FIELD_OF[value]],
            }))}
            value={goBy.aim}
            onChange={(aim) => {
              if (aim !== goBy.aim) aimAt(editor, { step, set: first, every: true }, aim);
            }}
          />
        </div>
      )}
      {children}
    </div>
  );
}
