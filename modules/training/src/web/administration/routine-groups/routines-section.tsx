import { Button } from "@wellkin/core/web";
import { CircleAlert, Plus } from "lucide-react";
import { useId } from "react";
import { useTrainingText } from "../../training-text.ts";
import { GroupCoverage } from "./group-coverage.tsx";
import { ADD_ROUTINES, ROUTINE_IN_GROUP } from "./group-field.ts";
import { GroupRoutines } from "./group-routines.tsx";
import { GroupStatus } from "./group-status.tsx";
import type { GroupEditorState } from "./use-group-editor.ts";
import type { GroupSide } from "./use-group-side.ts";

/** The routines, under whether users see the group with them and the muscles they cover. */
export function RoutinesSection({ editor, side }: { editor: GroupEditorState; side: GroupSide }) {
  const say = useTrainingText();
  const id = useId();
  const { routines, errors, standing } = editor;
  const missing = errors.routines ? `${id}-missing` : undefined;
  // It is what the button opens, so the heading stands in for the button until it closes.
  const isLibraryBeside = side.isBeside && side.library !== null;
  return (
    <section aria-labelledby={`${id}-routines`} className="mt-2 mb-6 flex flex-col gap-3">
      <div className="flex min-h-11 flex-wrap items-end justify-between gap-3">
        <h2
          id={`${id}-routines`}
          className="rounded-sm text-2xl leading-[1.3]"
          {...(isLibraryBeside && {
            tabIndex: -1,
            "aria-describedby": missing,
            [ROUTINE_IN_GROUP]: ADD_ROUTINES,
          })}
        >
          {say({ key: "modules.training.administration.groups.routines" })}
        </h2>
        {!isLibraryBeside && (
          <Button
            name={ADD_ROUTINES}
            variant="secondary"
            aria-describedby={missing}
            onClick={side.openLibrary}
          >
            <Plus aria-hidden className="size-5" />
            {say({ key: "modules.training.administration.groups.add" })}
          </Button>
        )}
      </div>
      <GroupStatus
        saved={standing.saved}
        draft={standing.draft}
        count={routines.length}
        onReview={(routine, control) => side.preview(routine, { control })}
      />
      {routines.length > 0 ? (
        <>
          <GroupCoverage routines={routines} />
          <GroupRoutines editor={editor} side={side} />
        </>
      ) : errors.routines ? (
        <p id={missing} className="text-error flex items-start gap-1 py-5 text-sm font-semibold">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {say(errors.routines)}
        </p>
      ) : (
        <p className="text-text-muted py-5">
          {say({ key: "modules.training.administration.groups.routines.none" })}
        </p>
      )}
    </section>
  );
}
