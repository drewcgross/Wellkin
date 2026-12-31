import { CircleAlert, CircleCheck } from "lucide-react";
import { toFinish } from "../../../routine/routine-readiness.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { DetailsMissing } from "../details-missing.tsx";
import { toFix } from "./draft-readiness.ts";
import { useEditor } from "./editor-context.ts";
import { HELD_MAX, tooMuchIn } from "./routine-room.ts";

/**
 * Whether the routine is ready to use, in one line: what stops the save first, then what is left
 * to fill in. Each field or step says for itself what it needs.
 */
export function Readiness({ isNameAsked }: { isNameAsked: boolean }) {
  const say = useTrainingText();
  const { draft, view } = useEditor();
  const missing = toFinish(draft, view.isRemoved);
  const isNameWrong = isNameAsked && missing.some(({ kind }) => kind === "name");
  if (isNameWrong || toFix(draft).length > 0) {
    return <Wrong text={{ key: "modules.training.routines.editor.fixErrors" }} />;
  }
  const [over] = tooMuchIn(draft);
  if (over !== undefined) {
    return (
      <Wrong
        text={{
          key: `modules.training.routines.editor.tooMany.${over}`,
          values: { max: String(HELD_MAX[over]) },
        }}
      />
    );
  }
  if (missing.length > 0) {
    return (
      <div role="status">
        {/* With no steps, what stands in their place says to add one. */}
        <DetailsMissing missing={draft.steps.length === 0 ? [] : missing} />
      </div>
    );
  }
  return (
    <p role="status" className="text-text-muted flex items-center gap-2">
      <CircleCheck aria-hidden className="text-success size-4.5 shrink-0" />
      {say({ key: "modules.training.routines.editor.ready" })}
    </p>
  );
}

function Wrong({ text }: { text: TrainingText }) {
  const say = useTrainingText();
  return (
    <p role="status" className="text-error flex items-center gap-2 font-semibold">
      <CircleAlert aria-hidden className="size-4.5 shrink-0" />
      {say(text)}
    </p>
  );
}
