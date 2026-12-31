import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { ButtonLink, LEAVE_ON_PURPOSE, PageLoad, type PageQuery } from "@wellkin/core/web";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { isFailure } from "../../is-failure.ts";
import { systemRoutinesQuery } from "../../routines/routines-query.ts";
import { useTrainingText } from "../../training-text.ts";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "../paths.ts";
import { GroupEditor } from "./group-editor.tsx";
import { type AdministeredGroup, administeredGroupQuery } from "./groups-query.ts";

interface Loaded {
  /** Null for a new group; "missing" for one that isn't there. */
  group: AdministeredGroup | "missing" | null;
}

/**
 * A new group, or a stored one. A new one stays open in the same editor once it is saved, at its
 * own address. A newer version read meanwhile never replaces what is being edited: saving finds
 * the change and offers it.
 */
export function GroupEditorPage() {
  const client = useClient();
  const navigate = useNavigate();
  const id = useParams().group ?? null;
  const [created, setCreated] = useState<string | null>(null);
  const isNew = id === null || id === created;
  const page = useQueries({
    queries: [
      systemRoutinesQuery(client),
      { ...administeredGroupQuery(client, id ?? ""), enabled: !isNew },
    ],
    combine: ([routines, group]): PageQuery<Loaded> => {
      const isMissing = isFailure(group.error, ErrorCode.NotFound);
      const read = isNew ? null : isMissing ? "missing" : group.data;
      const refetch = () => Promise.all([routines.refetch(), ...(isNew ? [] : [group.refetch()])]);
      return routines.data !== undefined && read !== undefined
        ? { status: "success", data: { group: read }, refetch }
        : { status: routines.isError || group.isError ? "error" : "pending", refetch };
    },
  });
  return (
    <PageLoad query={page}>
      {({ group }) =>
        group === "missing" ? (
          <NothingToEdit />
        ) : (
          <GroupEditor
            key={isNew ? "new" : id}
            group={group}
            onCreated={(saved) => {
              setCreated(saved);
              void navigate(`${ADMINISTRATION_ROUTINE_GROUPS_PATH}/${saved}`, {
                replace: true,
                state: LEAVE_ON_PURPOSE,
              });
            }}
          />
        )
      }
    </PageLoad>
  );
}

function NothingToEdit() {
  const say = useTrainingText();
  return (
    // On the editor's margins, where the group would have been.
    <div className="flex flex-col items-start gap-3 max-sm:px-1 max-sm:pt-1 sm:-mt-2">
      <h1 className="text-3xl leading-[1.3]">
        {say({ key: "modules.training.administration.groups.missing" })}
      </h1>
      <p className="text-text-muted">
        {say({ key: "modules.training.administration.groups.missing.about" })}
      </p>
      <ButtonLink variant="secondary" to={ADMINISTRATION_ROUTINE_GROUPS_PATH}>
        {say({ key: "modules.training.administration.groups.missing.seeAll" })}
      </ButtonLink>
    </div>
  );
}
