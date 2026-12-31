import { CircleCheck, Info } from "lucide-react";
import { StepKind } from "../../../routine/routine-document.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { toFinishText } from "../to-finish-text.ts";
import { HELD_MAX, type LeftToDo, leftToDo, type ToFix } from "./draft-readiness.ts";
import { useEditor } from "./editor-context.ts";
import { anchorOf } from "../field-anchor.ts";
import { useStepName } from "./use-place-text.ts";

const FIXES = [
  "rounds",
  "sets",
  "repetitions",
  "hold",
  "distance",
  "duration",
  "pace",
  "time",
  "text",
  "load",
  "assistance",
  "setting",
  "reps-in-reserve",
  "recovery",
  "recovery.note",
  "note",
] as const;
const OWN = {
  name: { key: "modules.training.routines.editor.fix.name" },
  description: { key: "modules.training.routines.editor.fix.description" },
  note: { key: "modules.training.routines.editor.fix.routineNote" },
  tooManySteps: {
    key: "modules.training.routines.editor.fix.tooManySteps",
    values: { max: String(HELD_MAX.tooManySteps) },
  },
  tooManySets: {
    key: "modules.training.routines.editor.fix.tooManySets",
    values: { max: String(HELD_MAX.tooManySets) },
  },
} as const satisfies Record<string, TrainingText>;
const isOwn = (part: string): part is keyof typeof OWN => Object.hasOwn(OWN, part);

const fixText = ({ step, part }: ToFix, nameOf: ReturnType<typeof useEditor>["nameOf"]) => {
  if (step === null) return isOwn(part) ? OWN[part] : OWN.name;
  const known = FIXES.find((each) => each === part) ?? "other";
  return {
    key: `modules.training.routines.editor.fix.${known}`,
    values: { name: nameOf(step) },
  } as const;
};

const fieldOf = (item: LeftToDo) => (item.kind === "value" ? item.field : anchorOf(item));

/** Whether the routine is ready to use, or each thing left to do, linked to where it is done. */
export function Readiness({ onOpen }: { onOpen: (field: string) => void }) {
  const say = useTrainingText();
  const { draft, nameOf, view } = useEditor();
  const stepName = useStepName();
  // Two series often have one name, so a series is told apart by its number.
  const fixNameOf: typeof nameOf = (step) =>
    step.kind === StepKind.Series ? stepName(draft, step) : nameOf(step);
  const left = leftToDo(draft, view.isRemoved);
  if (left.length === 0) {
    return (
      <p role="status" className="text-text-muted flex items-center gap-2">
        <CircleCheck aria-hidden className="text-success size-4.5 shrink-0" />
        {say({ key: "modules.training.routines.editor.ready" })}
      </p>
    );
  }
  return (
    <div role="status" className="flex basis-full flex-col">
      <p className="flex items-center gap-2">
        <Info aria-hidden className="text-info size-4.5 shrink-0" />
        <span>
          <strong className="font-semibold">
            {say({ key: "modules.training.routines.notReadyYet" })}
          </strong>
          {" · "}
          {say({ key: "modules.training.routines.toFinish", values: { count: left.length } })}
        </span>
      </p>
      <ul className="flex flex-wrap gap-x-5 ps-7">
        {left.map((item) => {
          const field = fieldOf(item);
          return (
            <li key={item.kind === "value" ? `${field} ${item.part}` : field}>
              <a
                href={`#${field}`}
                className="text-primary hover:text-primary-hover inline-flex min-h-11 items-center font-semibold underline-offset-3 hover:underline"
                onClick={(event) => {
                  event.preventDefault();
                  onOpen(field);
                }}
              >
                {say(item.kind === "value" ? fixText(item, fixNameOf) : toFinishText(item))}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
