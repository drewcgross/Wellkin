import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ButtonLink, PageLoad, type PageQuery, toast, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { type CheckIn, checkInName, checkInsQuery, useCheckInCommand } from "./check-ins-query.ts";
import { type Measure, measureName } from "./display.ts";
import { GroupEmpty, GroupList, GroupPanel, GroupRow } from "./group-panel.tsx";
import { measuresQuery } from "./measures-query.ts";
import { editCheckInPath, NEW_CHECK_IN_PATH } from "./paths.ts";
import { useSheetLinks } from "./sheet-request.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

/**
 * The user's check-ins, what they record together: start one, create one, or edit, reorder and
 * delete one from its ⋯ menu. Nothing here is ever due, missed or scored.
 */
export function CheckInsSection() {
  const say = useBiometricsText();
  const client = useClient();
  const page = useQueries({
    queries: [checkInsQuery(client), measuresQuery(client)],
    combine: ([checkIns, measures]): PageQuery<{ checkIns: CheckIn[]; measures: Measure[] }> => {
      const refetch = () => Promise.all([checkIns.refetch(), measures.refetch()]);
      if (checkIns.isSuccess && measures.isSuccess) {
        return {
          status: "success",
          data: { checkIns: checkIns.data.items, measures: measures.data.items },
          refetch,
        };
      }
      return { status: checkIns.isError || measures.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <GroupPanel
      tone="record"
      icon={<Plus className="size-5" />}
      title={say({ key: "modules.biometrics.checkIns.title" })}
      purpose={say({ key: "modules.biometrics.checkIns.purpose" })}
      create={
        <ButtonLink to={NEW_CHECK_IN_PATH} variant="secondary">
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.biometrics.checkIns.new" })}
        </ButtonLink>
      }
      intro={say({ key: "modules.biometrics.checkIns.intro" })}
    >
      <PageLoad query={page}>
        {({ checkIns, measures }) =>
          checkIns.length === 0 ? (
            <GroupEmpty>{say({ key: "modules.biometrics.checkIns.empty" })}</GroupEmpty>
          ) : (
            <CheckInList checkIns={checkIns} measures={measures} />
          )
        }
      </PageLoad>
    </GroupPanel>
  );
}

function CheckInList({ checkIns, measures }: { checkIns: CheckIn[]; measures: Measure[] }) {
  const text = useText();
  const navigate = useNavigate();
  const sheetLink = useSheetLinks();
  const say = useBiometricsText();
  const reorder = useCheckInCommand("modules.biometrics.reorderCheckIns");
  const remove = useCheckInCommand("modules.biometrics.deleteCheckIn", () =>
    toast.success({ key: "modules.biometrics.checkIns.deleted" } satisfies BiometricsText),
  );
  const busy = reorder.isPending || remove.isPending;
  const move = (index: number, by: -1 | 1) => {
    const ids = checkIns.map(({ id }) => id);
    const [moved] = ids.splice(index, 1);
    if (moved === undefined) return;
    ids.splice(index + by, 0, moved);
    reorder.mutate({ ids });
  };

  return (
    <GroupList>
      {checkIns.map((checkIn, index) => {
        const name = checkInName(checkIn, text);
        const members = checkIn.members.flatMap((id) => {
          const measure = measures.find((known) => known.id === id);
          return measure ? [{ key: id, name: text(measureName(measure)) }] : [];
        });
        return (
          <GroupRow
            key={checkIn.id}
            name={name}
            members={members}
            membersLabel={say({ key: "modules.biometrics.checkIns.membersOf", values: { name } })}
            noMembers={say({ key: "modules.biometrics.checkIns.noMembers" })}
            action={
              <ButtonLink
                to={sheetLink({ mode: "checkIn", checkIn: checkIn.id })}
                aria-label={say({
                  key: "modules.biometrics.checkIns.startNamed",
                  values: { name },
                })}
              >
                {say({ key: "modules.biometrics.checkIns.start" })}
              </ButtonLink>
            }
            menuLabel={
              {
                key: "modules.biometrics.checkIns.actions",
                values: { name },
              } satisfies BiometricsText
            }
            items={[
              {
                label: { key: "modules.biometrics.checkIns.edit" } satisfies BiometricsText,
                onSelect: () => void navigate(editCheckInPath(checkIn.id)),
              },
              ...(busy || index === 0
                ? []
                : [
                    {
                      label: { key: "modules.biometrics.actions.moveUp" } satisfies BiometricsText,
                      onSelect: () => move(index, -1),
                    },
                  ]),
              ...(busy || index === checkIns.length - 1
                ? []
                : [
                    {
                      label: {
                        key: "modules.biometrics.actions.moveDown",
                      } satisfies BiometricsText,
                      onSelect: () => move(index, 1),
                    },
                  ]),
            ]}
            remove={{
              label: { key: "modules.biometrics.checkIns.delete" } satisfies BiometricsText,
              title: {
                key: "modules.biometrics.checkIns.deleteTitle",
                values: { name },
              } satisfies BiometricsText,
              description: {
                key: "modules.biometrics.checkIns.deleteDescription",
              } satisfies BiometricsText,
              onConfirm: () => remove.mutate({ id: checkIn.id, expectedVersion: checkIn.version }),
            }}
          />
        );
      })}
    </GroupList>
  );
}
