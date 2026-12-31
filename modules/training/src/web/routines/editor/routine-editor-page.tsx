import { useQueries } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode, type UnitSystem } from "@wellkin/core";
import { LEAVE_ON_PURPOSE, PageLoad, type PageQuery, TextLink } from "@wellkin/core/web";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useAvailableEquipment } from "../../equipment-query.ts";
import { editRoutinePath, ROUTINES_PATH, routinePath } from "../../paths.ts";
import { useTrainingText } from "../../training-text.ts";
import { prefsQuery, type Routine, routineQuery } from "../routines-query.ts";
import { RoutineEditor } from "./routine-editor.tsx";

interface Loaded {
  /** Null for a new routine; "missing" for one the user can't see. */
  routine: Routine | "missing" | null;
  unitSystem: UnitSystem;
}

/**
 * New routine, and Edit over one of the user's own. A new one stays open in the same editor once
 * it is saved, at its own address. A newer version read meanwhile never replaces what the user is
 * editing: saving finds the change and offers it.
 */
export function RoutineEditorPage() {
  const client = useClient();
  const navigate = useNavigate();
  const available = useAvailableEquipment();
  const id = useParams().routine ?? null;
  const [created, setCreated] = useState<string | null>(null);
  const isNew = id === null || id === created;
  const page = useQueries({
    queries: [prefsQuery(client), { ...routineQuery(client, id ?? ""), enabled: !isNew }],
    combine: ([prefs, routine]): PageQuery<Loaded> => {
      const isMissing =
        routine.error instanceof FailedResult && routine.error.failure.code === ErrorCode.NotFound;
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
        ) : routine !== null && routine.origin !== "private" ? (
          <NotYours routine={routine} />
        ) : (
          <RoutineEditor
            key={isNew ? "new" : id}
            routine={routine}
            unitSystem={unitSystem}
            available={available}
            onCreated={(saved) => {
              setCreated(saved);
              void navigate(editRoutinePath(saved), { replace: true, state: LEAVE_ON_PURPOSE });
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
  return (
    <div className="flex flex-col items-start gap-1">
      <h1 className="text-2xl">{say({ key: "modules.training.routines.missing" })}</h1>
      <p className="text-text-muted">{say({ key: "modules.training.routines.missing.about" })}</p>
      <TextLink to={ROUTINES_PATH}>
        {say({ key: "modules.training.routines.missing.seeAll" })}
      </TextLink>
    </div>
  );
}

function NotYours({ routine }: { routine: Routine }) {
  const say = useTrainingText();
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
