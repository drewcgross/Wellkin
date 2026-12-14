import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  PageLoad,
  type PageQuery,
  toast,
  useText,
} from "@wellkin/core/web";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useId } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure, measureName } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import {
  editTrackingGroupPath,
  NEW_TRACKING_GROUP_PATH,
  trackingGroupMeasuresPath,
} from "./paths.ts";
import {
  type TrackingGroup,
  trackingGroupsQuery,
  useTrackingGroupCommand,
} from "./tracking-groups-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * The user's tracking groups, what they review together: view one's measures, or create, edit,
 * reorder and delete them. Tracking groups organise review only; they never ask for readings.
 */
export function TrackingGroupsSection() {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useId();
  const client = useClient();
  const page = useQueries({
    queries: [trackingGroupsQuery(client), measuresQuery(client)],
    combine: ([groups, measures]): PageQuery<{
      groups: TrackingGroup[];
      measures: Measure[];
    }> => {
      const refetch = () => Promise.all([groups.refetch(), measures.refetch()]);
      if (groups.isSuccess && measures.isSuccess) {
        return {
          status: "success",
          data: { groups: groups.data.items, measures: measures.data.items },
          refetch,
        };
      }
      return { status: groups.isError || measures.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="text-text-strong text-2xl">
            {say({ key: "modules.biometrics.trackingGroups.title" })}
          </h2>
          <p className="font-semibold">
            {say({ key: "modules.biometrics.trackingGroups.purpose" })}
          </p>
        </div>
        <ButtonLink to={NEW_TRACKING_GROUP_PATH} variant="secondary">
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.biometrics.trackingGroups.new" })}
        </ButtonLink>
      </div>
      <p className="text-text-muted">{say({ key: "modules.biometrics.trackingGroups.intro" })}</p>
      <PageLoad query={page}>
        {({ groups, measures }) =>
          groups.length === 0 ? (
            <p>{say({ key: "modules.biometrics.trackingGroups.empty" })}</p>
          ) : (
            <GroupList groups={groups} measures={measures} />
          )
        }
      </PageLoad>
    </section>
  );
}

function GroupList({ groups, measures }: { groups: TrackingGroup[]; measures: Measure[] }) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const reorder = useTrackingGroupCommand("modules.biometrics.reorderTrackingGroups");
  const remove = useTrackingGroupCommand("modules.biometrics.deleteTrackingGroup", () =>
    toast.success({ key: "modules.biometrics.trackingGroups.deleted" } satisfies BiometricsText),
  );
  const busy = reorder.isPending || remove.isPending;
  const move = (index: number, by: -1 | 1) => {
    const ids = groups.map(({ id }) => id);
    const [moved] = ids.splice(index, 1);
    if (moved === undefined) return;
    ids.splice(index + by, 0, moved);
    reorder.mutate({ ids });
  };

  return (
    <ul className="flex flex-col gap-4">
      {groups.map((group, index) => {
        const { name } = group;
        const members = group.members.flatMap((id) => {
          const measure = measures.find((known) => known.id === id);
          return measure ? [{ id, name: text(measureName(measure)) }] : [];
        });
        return (
          <li key={group.id} className="border-border flex flex-col gap-3 rounded-xl border p-4">
            <h3 className="text-text-strong text-xl">{name}</h3>
            {members.length === 0 ? (
              <p className="text-text-muted">
                {say({ key: "modules.biometrics.trackingGroups.noMembers" })}
              </p>
            ) : (
              <ol
                aria-label={say({
                  key: "modules.biometrics.trackingGroups.membersOf",
                  values: { name },
                })}
                className="flex flex-wrap gap-2"
              >
                {members.map((member) => (
                  <li key={member.id} className="bg-selected/50 rounded-full px-3 py-1 text-sm">
                    {member.name}
                  </li>
                ))}
              </ol>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <ButtonLink
                to={trackingGroupMeasuresPath(group.id)}
                aria-label={say({
                  key: "modules.biometrics.trackingGroups.viewMeasuresNamed",
                  values: { name },
                })}
              >
                {say({ key: "modules.biometrics.trackingGroups.viewMeasures" })}
              </ButtonLink>
              <ButtonLink
                to={editTrackingGroupPath(group.id)}
                aria-label={say({
                  key: "modules.biometrics.trackingGroups.editNamed",
                  values: { name },
                })}
                variant="secondary"
              >
                {say({ key: "modules.biometrics.trackingGroups.edit" })}
              </ButtonLink>
              <Button
                variant="secondary"
                className="px-3"
                disabled={busy || index === 0}
                aria-label={say({
                  key: "modules.biometrics.trackingGroups.moveUp",
                  values: { name },
                })}
                onClick={() => move(index, -1)}
              >
                <ArrowUp aria-hidden className="size-5" />
              </Button>
              <Button
                variant="secondary"
                className="px-3"
                disabled={busy || index === groups.length - 1}
                aria-label={say({
                  key: "modules.biometrics.trackingGroups.moveDown",
                  values: { name },
                })}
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
                      key: "modules.biometrics.trackingGroups.deleteNamed",
                      values: { name },
                    })}
                  >
                    {say({ key: "modules.biometrics.trackingGroups.delete" })}
                  </Button>
                }
                title={
                  {
                    key: "modules.biometrics.trackingGroups.deleteTitle",
                    values: { name },
                  } satisfies BiometricsText
                }
                description={
                  {
                    key: "modules.biometrics.trackingGroups.deleteDescription",
                  } satisfies BiometricsText
                }
                confirmLabel={
                  { key: "modules.biometrics.trackingGroups.delete" } satisfies BiometricsText
                }
                onConfirm={() => remove.mutate({ id: group.id, expectedVersion: group.version })}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
