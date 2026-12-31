import { ActionMenu, type ActionMenuItem, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import { MuscleInformation, musclesKnown } from "../../../routine/group-facts.ts";
import { MuscleThumbnail } from "../../muscle-figure.tsx";
import { musclesLine } from "../../routines/summary-text.ts";
import { timeText } from "../../routines/time-text.ts";
import { useNarrowPage } from "../../routines/use-narrow-page.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { ADMINISTRATION_ROUTINES_PATH } from "../paths.ts";
import { ROUTINE_IN_GROUP } from "./group-field.ts";
import type { GroupRoutine } from "./groups-query.ts";
import type { GroupEditorState } from "./use-group-editor.ts";

const MOST_MUSCLES = 3;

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
    ].join(" · ");
  };
}

/** The group's routines in order, each to move, take out or open. */
export function GroupRoutines({
  editor: { routines, group, saving, move, remove },
}: {
  editor: Pick<GroupEditorState, "routines" | "group" | "saving" | "move" | "remove">;
}) {
  const say = useTrainingText();
  const id = useId();
  // A new one isn't stored empty either, but has nothing to lose yet.
  const isLast = group !== null && routines.length === 1;
  return (
    <>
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

function RoutineRow({
  routine,
  isRefused,
  position,
  items,
}: {
  routine: GroupRoutine;
  /** The group couldn't be saved with it. */
  isRefused: boolean;
  position: number;
  items: readonly ActionMenuItem[];
}) {
  const say = useTrainingText();
  const factsOf = useRoutineFacts();
  const isNarrow = useNarrowPage();
  const { id, name, muscles, ready, retiredAt } = routine;
  return (
    <li className="border-border flex items-center gap-3 py-2 not-first:border-t @max-[480px]:gap-2">
      <span className="text-text-muted w-5 shrink-0 text-right font-semibold tabular-nums @max-[480px]:w-4.5">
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
        <Link
          to={`${ADMINISTRATION_ROUTINES_PATH}/${id}`}
          {...{ [ROUTINE_IN_GROUP]: id }}
          className="text-text-strong -mx-1 min-h-6 max-w-full self-start rounded-sm px-1 font-semibold no-underline underline-offset-3 hover:underline focus-visible:outline-offset-0"
        >
          {/* oxlint-disable-next-line wellkin/fixed-control-label -- the link's text is the name of the routine it opens */}
          {name}
        </Link>
        <p className="text-text-muted text-sm">{factsOf(routine, isNarrow)}</p>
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
              {" · "}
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
