import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  ButtonLink,
  PageLoad,
  type PageQuery,
  TextLink,
  toast,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router";
import {
  type CheckIn,
  checkInDescription,
  checkInName,
  checkInsQuery,
  useCheckInCommand,
} from "./check-ins-query.ts";
import { type Measurement, namedMembers } from "./display.ts";
import {
  MeasurementSetEmpty,
  MeasurementSetList,
  MeasurementSetPanel,
  MeasurementSetRow,
} from "./measurement-set-panel.tsx";
import { measurementsQuery } from "./measurements-query.ts";
import { editCheckInPath, NEW_CHECK_IN_PATH } from "./paths.ts";
import { useSheetLinks } from "./sheet-request.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

/** The page the section is on, which a task started from it returns to. */
const GROUPS = { key: "modules.biometrics.tabs.groups" } satisfies BiometricsText;

/**
 * The user's check-ins, what they record together: start one, create one, or edit, reorder and
 * delete one from its ⋯ menu. Nothing here is ever due, missed or scored.
 */
export function CheckInsSection() {
  const say = useBiometricsText();
  const startHere = useStartTaskHere(GROUPS);
  const client = useClient();
  const page = useQueries({
    queries: [checkInsQuery(client), measurementsQuery(client)],
    combine: ([checkIns, measurements]): PageQuery<{
      checkIns: CheckIn[];
      measurements: Measurement[];
    }> => {
      const refetch = () => Promise.all([checkIns.refetch(), measurements.refetch()]);
      if (checkIns.isSuccess && measurements.isSuccess) {
        return {
          status: "success",
          data: { checkIns: checkIns.data.items, measurements: measurements.data.items },
          refetch,
        };
      }
      return { status: checkIns.isError || measurements.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <MeasurementSetPanel
      title={say({ key: "modules.biometrics.checkIns.title" })}
      purpose={say({ key: "modules.biometrics.checkIns.purpose" })}
      create={
        <ButtonLink to={NEW_CHECK_IN_PATH} state={startHere} variant="secondary">
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.biometrics.checkIns.new" })}
        </ButtonLink>
      }
      intro={say({ key: "modules.biometrics.checkIns.intro" })}
    >
      <PageLoad query={page}>
        {({ checkIns, measurements }) =>
          checkIns.length === 0 ? (
            <MeasurementSetEmpty>
              {say({ key: "modules.biometrics.checkIns.empty" })}
            </MeasurementSetEmpty>
          ) : (
            <CheckInList checkIns={checkIns} measurements={measurements} />
          )
        }
      </PageLoad>
    </MeasurementSetPanel>
  );
}

function CheckInList({
  checkIns,
  measurements,
}: {
  checkIns: CheckIn[];
  measurements: Measurement[];
}) {
  const text = useText();
  const navigate = useNavigate();
  const sheetLink = useSheetLinks();
  const say = useBiometricsText();
  const startHere = useStartTaskHere(GROUPS);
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
    <MeasurementSetList>
      {checkIns.map((checkIn, index) => {
        const name = checkInName(checkIn, text);
        return (
          <MeasurementSetRow
            key={checkIn.id}
            kind="checkIn"
            name={name}
            description={checkInDescription(checkIn, text)}
            members={namedMembers(checkIn.members, measurements, text)}
            renderPrimaryAction={(nameId) => (
              <TextLink
                to={sheetLink({ mode: "checkIn", checkIn: checkIn.id })}
                chevron
                aria-describedby={nameId}
              >
                {say({ key: "modules.biometrics.checkIns.start" })}
              </TextLink>
            )}
            order={{ index, count: checkIns.length, onMove: move, busy }}
            onEdit={() => void navigate(editCheckInPath(checkIn.id), { state: startHere })}
            onDelete={() => remove.mutate({ id: checkIn.id, expectedVersion: checkIn.version })}
          />
        );
      })}
    </MeasurementSetList>
  );
}
