import { ActionMenu, type ActionMenuItem, useText } from "@wellkin/core/web";
import { CircleAlert, GripVertical } from "lucide-react";
import { type ComponentProps, useId } from "react";
import { MuscleInformation, musclesKnown } from "../../../routine/group-facts.ts";
import { MuscleThumbnail } from "../../muscle-figure.tsx";
import { musclesLine } from "../../routines/summary-text.ts";
import { timeText } from "../../routines/time-text.ts";
import { useNarrowPage } from "../../routines/use-narrow-page.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { ROUTINE_IN_GROUP } from "./group-field.ts";
import type { GroupRoutine } from "./groups-query.ts";
import type { GroupEditorState } from "./use-group-editor.ts";
import type { GroupSide } from "./use-group-side.ts";
import { REORDERED, useReorder } from "./use-reorder.ts";

const MOST_MUSCLES = 3;
/** Stays with what it follows: a line that wraps never starts with it. */
const SEPARATOR = "\u00a0· ";

const MISSING = {
  [MuscleInformation.None]: { key: "modules.training.variations.musclesUnspecified" },
  [MuscleInformation.Some]: { key: "modules.training.administration.groups.routine.someMuscles" },
} as const satisfies Partial<Record<MuscleInformation, TrainingText>>;

/**
 * A routine's level, time and muscles, on one line. `isShort` leaves the muscles out, but for
 * saying that they aren't all known.
 */
export function useRoutineFacts() {
  const say = useTrainingText();
  const text = useText();
  return ({ level, time, muscles }: GroupRoutine, isShort: boolean): string => {
    const known = musclesKnown(muscles);
    const working = isShort
      ? known === MuscleInformation.All
        ? []
        : [say(MISSING[known])]
      : [musclesLine(muscles, MOST_MUSCLES, say)];
    return [
      ...(level === null ? [] : [say({ key: `modules.training.routines.level.${level}` })]),
      timeText(time, { text }).replaceAll(" ", "\u00a0"),
      ...working,
    ]
      .join(" · ")
      .replaceAll(" · ", SEPARATOR);
  };
}

/** The group's routines in order, each to drag or move, take out or look at. */
export function GroupRoutines({
  editor: { routines, group, saving, move, remove, reorder, dragged },
  side,
}: {
  editor: Pick<
    GroupEditorState,
    "routines" | "group" | "saving" | "move" | "remove" | "reorder" | "dragged"
  >;
  side: Pick<GroupSide, "isBeside" | "previewed" | "preview">;
}) {
  const say = useTrainingText();
  const id = useId();
  // A new one isn't stored empty either, but has nothing to lose yet.
  const isLast = group !== null && routines.length === 1;
  const { lifted, said, handleOf } = useReorder({
    order: routines.map((routine) => routine.id),
    onOrder: reorder,
    onDropped: dragged,
  });
  return (
    <>
      <p id={`${id}-reorder`} hidden>
        {say({ key: "modules.training.administration.groups.reorder.how" })}
      </p>
      <p aria-live="assertive" className="sr-only">
        {said}
      </p>
      <ol
        aria-describedby={isLast ? `${id}-last` : undefined}
        className="border-border bg-surface rounded-2xl border px-4 @max-[480px]:px-3"
      >
        {routines.map((routine, index) => {
          const items: ActionMenuItem[] = [
            ...(index > 0
              ? [
                  {
                    label: {
                      key: "modules.training.routines.editor.moveUp",
                    } satisfies TrainingText,
                    onSelect: () => move(routine, -1),
                  },
                ]
              : []),
            ...(index < routines.length - 1
              ? [
                  {
                    label: {
                      key: "modules.training.routines.editor.moveDown",
                    } satisfies TrainingText,
                    onSelect: () => move(routine, 1),
                  },
                ]
              : []),
            ...(isLast
              ? []
              : [
                  {
                    label: {
                      key: "modules.training.administration.groups.routine.remove",
                    } satisfies TrainingText,
                    destructive: true,
                    movesFocus: true,
                    onSelect: () => remove(routine),
                  },
                ]),
          ];
          return (
            <RoutineRow
              key={routine.id}
              routine={routine}
              isRefused={routine.id === saving.refused}
              position={index + 1}
              items={items}
              isLifted={routine.id === lifted}
              // A sheet covers the row it is about; beside it, the row says which it is.
              isPreviewed={side.isBeside && routine.id === side.previewed?.routine}
              onPreview={() => side.preview(routine.id, { control: routine.id })}
              handle={{ "aria-describedby": `${id}-reorder`, ...handleOf(routine) }}
            />
          );
        })}
      </ol>
      {isLast && (
        <p id={`${id}-last`} className="text-text-muted text-sm">
          {say({ key: "modules.training.administration.groups.routines.last" })}
        </p>
      )}
    </>
  );
}

/** Raised over the list, which its edges pass; the line under it goes with its own. */
const LIFTED =
  "bg-surface outline-primary relative z-2 -mx-2.5 rounded-xl border-transparent px-2.5 shadow-[0_8px_24px_color-mix(in_oklab,var(--wk-text)_22%,transparent)] outline-2 [&+li]:border-transparent";
/** Shaded from edge to edge of the list. */
const PREVIEWED =
  "bg-accent-surface border-border -mx-4 px-4 first:rounded-t-2xl last:rounded-b-2xl [&+li]:border-transparent @max-[480px]:-mx-3 @max-[480px]:px-3";

function RoutineRow({
  routine,
  isRefused,
  position,
  items,
  isLifted,
  isPreviewed,
  onPreview,
  handle,
}: {
  routine: GroupRoutine;
  /** The group couldn't be saved with it. */
  isRefused: boolean;
  position: number;
  items: readonly ActionMenuItem[];
  isLifted: boolean;
  isPreviewed: boolean;
  onPreview: () => void;
  /** What makes its handle drag it. */
  handle: ComponentProps<"button">;
}) {
  const say = useTrainingText();
  const factsOf = useRoutineFacts();
  const isNarrow = useNarrowPage();
  const { id, name, muscles, ready, retiredAt } = routine;
  return (
    <li
      {...{ [REORDERED]: id }}
      className={`flex scroll-mt-20 scroll-mb-36 items-center gap-3 py-2 not-first:border-t @max-[480px]:gap-2 ${isLifted ? LIFTED : isPreviewed ? PREVIEWED : "border-border"}`}
    >
      <button
        type="button"
        aria-label={say({
          key: "modules.training.administration.groups.reorder",
          values: { name },
        })}
        aria-pressed={isLifted}
        {...handle}
        className={`hover:bg-accent-surface flex h-11 w-8 shrink-0 touch-none items-center justify-center rounded-lg @max-[480px]:-ml-1.5 @max-[480px]:w-7 ${isLifted ? "text-primary cursor-grabbing" : "text-text-muted hover:text-text cursor-grab"}`}
      >
        <GripVertical aria-hidden className="size-5" />
      </button>
      <span
        className={`${isPreviewed ? "text-text-strong" : "text-text-muted"} w-5 shrink-0 text-right font-semibold tabular-nums @max-[480px]:w-4.5`}
      >
        {position}
      </span>
      {!isNarrow && (
        <MuscleThumbnail
          size="member"
          primary={muscles.primary.map((muscle) => muscle.id)}
          // Without a primary muscle, the secondary ones are all there is to shade.
          sought={muscles.primary.length > 0 ? [] : muscles.secondary}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">
        <button
          type="button"
          {...{ [ROUTINE_IN_GROUP]: id }}
          aria-current={isPreviewed || undefined}
          onClick={onPreview}
          className="text-text-strong -mx-1 min-h-6 max-w-full self-start rounded-sm px-1 text-left font-semibold underline-offset-3 hover:underline focus-visible:outline-offset-0"
        >
          {/* oxlint-disable-next-line wellkin/fixed-control-label -- the button's text is the name of the routine it opens */}
          {name}
        </button>
        <p className={`text-sm ${isPreviewed ? "" : "text-text-muted"}`}>
          {factsOf(routine, isNarrow)}
        </p>
        {isRefused ? (
          <p className="text-error flex items-start gap-1 text-sm font-semibold">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {say({ key: "modules.training.administration.groups.routine.gone" })}
          </p>
        ) : (
          (retiredAt !== null || !ready) && (
            <p className="text-sm">
              <strong className="font-semibold whitespace-nowrap">
                {say(
                  retiredAt !== null
                    ? { key: "modules.training.administration.groups.retired" }
                    : { key: "modules.training.administration.routines.notReady" },
                )}
              </strong>
              {SEPARATOR}
              {say(
                retiredAt !== null
                  ? { key: "modules.training.administration.groups.routine.retired" }
                  : { key: "modules.training.administration.groups.routine.notReady" },
              )}
            </p>
          )
        )}
      </div>
      {items.length > 0 && (
        <ActionMenu
          label={
            {
              key: "modules.training.administration.groups.routine.actions",
              values: { name },
            } satisfies TrainingText
          }
          items={items}
        />
      )}
    </li>
  );
}
