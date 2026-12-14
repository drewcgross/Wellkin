import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  PageLoad,
  type PageQuery,
  toast,
} from "@wellkin/core/web";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useId } from "react";
import { type CheckIn, checkInsQuery, useCheckInCommand } from "./check-ins-query.ts";
import type { Measure } from "./display.ts";
import { CheckInCard } from "./check-in-card.tsx";
import { measuresQuery } from "./measures-query.ts";
import { editCheckInPath, NEW_CHECK_IN_PATH } from "./paths.ts";
import { useSheetLinks } from "./sheet-request.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

/**
 * The user's check-ins, what they record together: start one, or create, edit, reorder and delete
 * them. Nothing here is ever due, missed or scored.
 */
export function CheckInsSection() {
  const say = useBiometricsText();
  const id = useId();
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
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="text-text-strong text-2xl">
            {say({ key: "modules.biometrics.checkIns.title" })}
          </h2>
          <p className="font-semibold">{say({ key: "modules.biometrics.checkIns.purpose" })}</p>
        </div>
        <ButtonLink to={NEW_CHECK_IN_PATH} variant="secondary">
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.biometrics.checkIns.new" })}
        </ButtonLink>
      </div>
      <p className="text-text-muted">{say({ key: "modules.biometrics.checkIns.intro" })}</p>
      <PageLoad query={page}>
        {({ checkIns, measures }) =>
          checkIns.length === 0 ? (
            <p>{say({ key: "modules.biometrics.checkIns.empty" })}</p>
          ) : (
            <CheckInList checkIns={checkIns} measures={measures} />
          )
        }
      </PageLoad>
    </section>
  );
}

function CheckInList({ checkIns, measures }: { checkIns: CheckIn[]; measures: Measure[] }) {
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
    <ul className="flex flex-col gap-4">
      {checkIns.map((checkIn, index) => (
        <CheckInCard
          key={checkIn.id}
          checkIn={checkIn}
          measures={measures}
          renderActions={(name) => (
            <div className="flex flex-wrap items-center gap-2">
              <ButtonLink
                to={sheetLink({ mode: "checkIn", checkIn: checkIn.id })}
                aria-label={say({
                  key: "modules.biometrics.checkIns.startNamed",
                  values: { name },
                })}
              >
                {say({ key: "modules.biometrics.checkIns.start" })}
              </ButtonLink>
              <ButtonLink
                to={editCheckInPath(checkIn.id)}
                aria-label={say({ key: "modules.biometrics.checkIns.editNamed", values: { name } })}
                variant="secondary"
              >
                {say({ key: "modules.biometrics.checkIns.edit" })}
              </ButtonLink>
              <Button
                variant="secondary"
                className="px-3"
                disabled={busy || index === 0}
                aria-label={say({ key: "modules.biometrics.checkIns.moveUp", values: { name } })}
                onClick={() => move(index, -1)}
              >
                <ArrowUp aria-hidden className="size-5" />
              </Button>
              <Button
                variant="secondary"
                className="px-3"
                disabled={busy || index === checkIns.length - 1}
                aria-label={say({ key: "modules.biometrics.checkIns.moveDown", values: { name } })}
                onClick={() => move(index, 1)}
              >
                <ArrowDown aria-hidden className="size-5" />
              </Button>
              <ConfirmDialog
                trigger={
                  <Button
                    variant="secondary"
                    className="ml-auto"
                    disabled={busy}
                    aria-label={say({
                      key: "modules.biometrics.checkIns.deleteNamed",
                      values: { name },
                    })}
                  >
                    {say({ key: "modules.biometrics.checkIns.delete" })}
                  </Button>
                }
                title={
                  {
                    key: "modules.biometrics.checkIns.deleteTitle",
                    values: { name },
                  } satisfies BiometricsText
                }
                description={
                  { key: "modules.biometrics.checkIns.deleteDescription" } satisfies BiometricsText
                }
                confirmLabel={
                  { key: "modules.biometrics.checkIns.delete" } satisfies BiometricsText
                }
                onConfirm={() =>
                  remove.mutate({ id: checkIn.id, expectedVersion: checkIn.version })
                }
              />
            </div>
          )}
        />
      ))}
    </ul>
  );
}
