import { Button } from "@wellkin/core/web";
import { useTrainingText } from "../../training-text.ts";
import { changesText } from "../library-change-text.ts";
import { LibraryNotice } from "../library-notice.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { exerciseField } from "../field-anchor.ts";
import { newsOf } from "./step-news.ts";

/** Says what became of a step's exercise in the library, each beside what to do about it. */
export function StepNotices({
  step,
  nameId,
}: {
  step: DraftExercise;
  /** The element that names the step's exercise. */
  nameId: string;
}) {
  const say = useTrainingText();
  const editor = useEditor();
  const { gone, now, changes } = newsOf(editor.view, step);
  if (gone === null && changes === null) return null;
  return (
    <div className="flex flex-col">
      {gone !== null && (
        <div className={LINE}>
          <LibraryNotice kind="gone" text={say(gone)} />
          <Button
            variant="link"
            name={exerciseField(step.id)}
            aria-describedby={nameId}
            onClick={() => editor.replace(step.id)}
          >
            {say({ key: "modules.training.routines.libraryChange.replace" })}
          </Button>
        </div>
      )}
      {changes !== null && now !== null && (
        <div className={LINE}>
          <LibraryNotice kind="updated" text={changesText(changes, now, say)} />
          <Button
            variant="link"
            aria-haspopup="dialog"
            aria-describedby={nameId}
            onClick={() => editor.review(step.id)}
          >
            {say({ key: "modules.training.routines.libraryChange.review" })}
          </Button>
        </div>
      )}
    </div>
  );
}

const LINE = "flex flex-wrap items-center gap-x-3";
