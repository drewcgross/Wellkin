import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ErrorCode, type UnitSystem } from "@wellkin/core";
import { isFailure } from "../../is-failure.ts";
import { LEAVE_ON_PURPOSE, PageLoad, type PageQuery, TextLink } from "@wellkin/core/web";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useTrainingText } from "../../training-text.ts";
import { useRoutineScope } from "../routine-scope.tsx";
import { prefsQuery, type Routine, routineQuery } from "../routines-query.ts";
import { useEquipmentBeside } from "../use-own-marks.ts";
import { RoutineEditor } from "./routine-editor.tsx";

interface Loaded {
  /** Null for a new routine; "missing" for one the user can't see. */
  routine: Routine | "missing" | null;
  unitSystem: UnitSystem;
}

/**
 * New routine, and Edit over one of the user's own. A new one stays open in the same editor once
 * it is saved, at its own address. A newer version read meanwhile never replaces what the user is
 * editing: saving finds the change and offers it. In the Training catalogue it is Wellkin's
 * routines instead, and a private one isn't there to edit.
 */
export function RoutineEditorPage() {
  const client = useClient();
  const navigate = useNavigate();
  const { system, changes, editPath } = useRoutineScope();
  const available = useEquipmentBeside();
  const id = useParams().routine ?? null;
  const [created, setCreated] = useState<string | null>(null);
  const isNew = id === null || id === created;
  const page = useQueries({
    queries: [prefsQuery(client), { ...routineQuery(client, id ?? ""), enabled: !isNew }],
    combine: ([prefs, routine]): PageQuery<Loaded> => {
      const isMissing = isFailure(routine.error, ErrorCode.NotFound);
      const read = isNew ? null : isMissing ? "missing" : routine.data;
      const refetch = () => Promise.all([prefs.refetch(), ...(isNew ? [] : [routine.refetch()])]);
      return prefs.data !== undefined && read !== undefined
        ? {
            status: "success",
            data: { routine: read, unitSystem: prefs.data.unitSystem },
            refetch,
          }
        : { status: prefs.isError || routine.isError ? "error" : "pending", refetch };
    },
  });
  return (
    <PageLoad query={page}>
      {({ routine, unitSystem }) =>
        routine === "missing" ? (
          <NothingToEdit />
        ) : routine !== null && !changes(routine) ? (
          system ? (
            <NothingToEdit />
          ) : (
            <NotYours routine={routine} />
          )
        ) : (
          <RoutineEditor
            key={isNew ? "new" : id}
            routine={routine}
            unitSystem={unitSystem}
            available={available}
            onCreated={(saved) => {
              setCreated(saved);
              void navigate(editPath(saved), { replace: true, state: LEAVE_ON_PURPOSE });
            }}
          />
        )
      }
    </PageLoad>
  );
}

/** In place of a routine that isn't the user's to see, or no longer exists: which isn't said. */
function NothingToEdit() {
  const say = useTrainingText();
  const { listPath } = useRoutineScope();
  return (
    <div className="flex flex-col items-start gap-1">
      <h1 className="text-2xl">{say({ key: "modules.training.routines.missing" })}</h1>
      <p className="text-text-muted">{say({ key: "modules.training.routines.missing.about" })}</p>
      <TextLink to={listPath}>{say({ key: "modules.training.routines.missing.seeAll" })}</TextLink>
    </div>
  );
}

function NotYours({ routine }: { routine: Routine }) {
  const say = useTrainingText();
  const { routinePath } = useRoutineScope();
  return (
    <div className="flex flex-col items-start gap-1">
      <h1 className="text-2xl">{say({ key: "modules.training.routines.editor.notYours" })}</h1>
      <p className="text-text-muted">
        {say({ key: "modules.training.routines.editor.notYours.about" })}
      </p>
      <TextLink to={routinePath(routine.id)}>
        {say({ key: "modules.training.routines.editor.notYours.open" })}
      </TextLink>
    </div>
  );
}
