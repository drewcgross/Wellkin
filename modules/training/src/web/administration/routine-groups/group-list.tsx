import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ButtonLink, PageLoad, useText } from "@wellkin/core/web";
import { ChevronRight, EyeOff, Plus } from "lucide-react";
import { Fragment, useId } from "react";
import { Link } from "react-router";
import { FEWEST_SEEN } from "../../../routine/group-visibility.ts";
import { GroupFigures } from "../../routines/group-figures.tsx";
import { groupFacts, groupTimeText } from "../../routines/group-text.ts";
import { timeText } from "../../routines/time-text.ts";
import { useNarrowPage } from "../../routines/use-narrow-page.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "../paths.ts";
import {
  type AdministeredGroup,
  administeredGroupsQuery,
  type Standing,
  standingOf,
} from "./groups-query.ts";
import { GROUP_LINK, useGroupListPlace } from "./list-place.ts";
import { reasonText } from "./visibility-text.ts";

/**
 * Every group of routines, by name: what users see in it, and whether they see it at all. The
 * whole row opens the group. Core's `ItemTable` isn't used: its rows are one line of columns that
 * each reflow, and these hold figures, a reason under each visibility and one stacked phone row.
 */
export function GroupList() {
  const say = useTrainingText();
  const groups = useQuery(administeredGroupsQuery(useClient()));
  return (
    <div className="max-w-270">
      <PageLoad query={groups}>
        {({ items }) => (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1">
                <h2 className="text-2xl leading-[1.3]">
                  {say({ key: "modules.training.administration.groups" })}
                </h2>
                <p className="text-text-muted">
                  {say({ key: "modules.training.administration.groups.about" })}
                </p>
              </div>
              <ButtonLink to={`${ADMINISTRATION_ROUTINE_GROUPS_PATH}/new`}>
                <Plus aria-hidden className="size-5" />
                {say({ key: "modules.training.administration.groups.new" })}
              </ButtonLink>
            </div>
            {items.length === 0 ? <NoGroups /> : <Groups groups={items} />}
          </div>
        )}
      </PageLoad>
    </div>
  );
}

function NoGroups() {
  const say = useTrainingText();
  return (
    <div className="border-border bg-surface flex flex-col gap-2 rounded-2xl border px-6 py-8">
      <h3 className="font-body text-base font-semibold">
        {say({ key: "modules.training.administration.groups.empty" })}
      </h3>
      <p className="text-text-muted max-w-[60ch]">
        {say({
          key: "modules.training.administration.groups.empty.about",
          values: { min: String(FEWEST_SEEN) },
        })}
      </p>
    </div>
  );
}

// Hover, press and focus reach 8px past the row's text on each side, so they never touch it.
const NAME_LINK =
  "text-text-strong font-semibold break-words no-underline outline-none after:absolute after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus";
// The explanation of a row's muscles isn't the row's link: over it, the row stays as it is.
const ROW =
  "relative [&:hover:not(:has([data-explanation]:hover))]:bg-accent-surface/50 [&:active:not(:has([data-explanation]:active))]:bg-selected [&:active:not(:has([data-explanation]:active))_.text-text-muted]:text-text";
const CELL = "border-border border-t py-3.5 pr-4 text-left align-top font-normal";
const COLUMNS = [
  { label: { key: "modules.training.administration.groups.column.name" }, width: "w-[30%]" },
  { label: { key: "modules.training.administration.groups.column.routines" }, width: "" },
  { label: { key: "modules.training.administration.groups.column.visibility" }, width: "w-1/4" },
] as const satisfies readonly { label: TrainingText; width: string }[];

function Groups({ groups }: { groups: readonly AdministeredGroup[] }) {
  const say = useTrainingText();
  const isNarrow = useNarrowPage();
  const { list, leaveFor } = useGroupListPlace();
  const rows = groups.map((group) => ({
    group,
    standing: standingOf({ isRetired: group.retiredAt !== null }, group.routines),
    onOpen: () => leaveFor(group.id),
  }));
  if (isNarrow) {
    return (
      <ul ref={list} className="border-border bg-surface rounded-2xl border px-4">
        {rows.map(({ group, ...row }) => (
          <StackedRow key={group.id} group={group} {...row} />
        ))}
      </ul>
    );
  }
  return (
    <div className="border-border bg-surface rounded-2xl border px-5 py-1">
      <table ref={list} className="w-full border-separate border-spacing-0">
        <caption className="sr-only">
          {say({ key: "modules.training.administration.groups" })}
        </caption>
        <thead>
          <tr className="text-text-muted text-left text-sm">
            {COLUMNS.map(({ label, width }) => (
              <th key={label.key} scope="col" className={`py-2.5 pr-4 font-medium ${width}`}>
                {say(label)}
              </th>
            ))}
            <th scope="col" className="w-5">
              <span className="sr-only">
                {say({ key: "modules.training.administration.groups.column.open" })}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ group, ...row }) => (
            <TableRow key={group.id} group={group} {...row} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface RowProps {
  group: AdministeredGroup;
  standing: Standing;
  onOpen: () => void;
}

function TableRow({ group, standing, onOpen }: RowProps) {
  const id = useId();
  return (
    <tr
      className={`${ROW} [--reach:color-mix(in_oklab,var(--color-accent-surface)_50%,transparent)] active:[--reach:var(--color-selected)] [&:hover:not(:has([data-explanation]:hover))]:shadow-[-8px_0_0_var(--reach),8px_0_0_var(--reach)]`}
    >
      <th scope="row" className={CELL}>
        <GroupLink id={id} group={group} onOpen={onOpen} reach="after:-inset-x-2 after:inset-y-0" />
        <Facts group={group} standing={standing} />
      </th>
      <td className={CELL}>
        <SeenRoutines standing={standing} nameId={id} />
      </td>
      <td className={CELL}>
        <Visibility group={group} standing={standing} />
      </td>
      <td className="border-border border-t py-3.5 align-top">
        <Chevron />
      </td>
    </tr>
  );
}

function StackedRow({ group, standing, onOpen }: RowProps) {
  const id = useId();
  return (
    <li
      className={`${ROW} border-border -mx-2 flex items-center gap-4 px-2 py-3.5 not-first:border-t`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div>
          <GroupLink id={id} group={group} onOpen={onOpen} reach="after:inset-0" />
        </div>
        <Facts group={group} standing={standing} />
        <div className="py-1">
          <SeenRoutines standing={standing} nameId={id} />
        </div>
        <Visibility group={group} standing={standing} />
      </div>
      <Chevron />
    </li>
  );
}

function GroupLink({
  id,
  group,
  onOpen,
  reach,
}: {
  id: string;
  group: AdministeredGroup;
  onOpen: () => void;
  /** How far past its row the link, and so its focus ring, reaches. */
  reach: string;
}) {
  return (
    <Link
      id={id}
      to={`${ADMINISTRATION_ROUTINE_GROUPS_PATH}/${group.id}`}
      {...{ [GROUP_LINK]: group.id }}
      className={`${NAME_LINK} ${reach}`}
      onClick={onOpen}
    >
      {/* oxlint-disable-next-line wellkin/fixed-control-label -- the link's text is the name of the group it opens */}
      {group.name}
    </Link>
  );
}

/** Its level, how many routines it has, and how long each that users see takes. */
function Facts({ group, standing: { usable } }: Pick<RowProps, "group" | "standing">) {
  const say = useTrainingText();
  const text = useText();
  const [only] = usable;
  const time =
    only === undefined
      ? []
      : [
          usable.length === 1
            ? timeText(only.time, { text })
            : groupTimeText(usable, { say, text }),
        ];
  const facts = [...groupFacts(group, say), ...time];
  return (
    <p className="text-text-muted text-sm">
      {facts.map((fact, index) => (
        <Fragment key={fact}>
          {index > 0 && " "}
          {/* A fact starts a line of its own before it is broken over two. */}
          <span className="inline-block">
            {fact}
            {index < facts.length - 1 && "\u00a0·"}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

/** What the routines users see of it work: ready to use and not retired. */
function SeenRoutines({ standing: { usable }, nameId }: { standing: Standing; nameId: string }) {
  const say = useTrainingText();
  return usable.length === 0 ? (
    <p className="text-text-muted pt-1.5 text-sm">
      {say({ key: "modules.training.administration.groups.noneSeen" })}
    </p>
  ) : (
    <div className="@container">
      <GroupFigures routines={usable} nameId={nameId} room="own" />
    </div>
  );
}

function Visibility({ group, standing }: Pick<RowProps, "group" | "standing">) {
  const say = useTrainingText();
  const reason = reasonText(standing, group.routines.length, say);
  return (
    <div>
      <p className="flex items-center gap-1 font-semibold">
        {group.retiredAt === null && standing.seen === null && (
          <EyeOff aria-hidden className="size-4" />
        )}
        {say({
          key:
            group.retiredAt !== null
              ? "modules.training.administration.groups.retired"
              : standing.seen === null
                ? "modules.training.administration.groups.hidden"
                : "modules.training.administration.groups.visible",
        })}
      </p>
      {reason !== null && <p className="text-text-muted mt-0.5 text-sm">{reason}</p>}
    </div>
  );
}

const Chevron = () => <ChevronRight aria-hidden className="text-primary size-5 shrink-0" />;
