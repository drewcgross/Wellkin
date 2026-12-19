import {
  type DateDisplay,
  type DescriptorOf,
  formatDate,
  instantAt,
  type QuantityDisplay,
} from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { CircleCheck } from "lucide-react";
import { useId } from "react";
import type { GoalsMessages } from "../../messages.ts";
import type { Goal } from "./display.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type AvailableProgress = Extract<Goal["progress"], { available: true }>;

export interface GoalTilesProps {
  goal: Goal;
  progress: AvailableProgress;
  display: QuantityDisplay;
  /** The user's calendar and date format. */
  prefs: DateDisplay;
}

/**
 * A goal's facts as four tiles: Current, To go (with when it was first met, if met before but not
 * now) or Target met with the date first met, Deadline
 * (with "Passed") and Started (Period, once closed). Descriptive only: no percentages, no
 * projections, and a met target or passed deadline never closes or fails the goal.
 */
export function GoalTiles({ goal, progress, display, prefs }: GoalTilesProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const date = (instant: string) => formatDate(new Date(instant), prefs);
  const closed = goal.closedAt !== null;

  return (
    <ul
      aria-label={say({ key: "modules.goals.detail.progress" })}
      className="grid gap-3 sm:grid-cols-4"
    >
      <Tile
        label={say({ key: "modules.goals.tile.current" })}
        value={
          progress.current === null
            ? say({ key: "modules.goals.current.none" })
            : display.format(progress.current.value)
        }
        sub={progress.current === null ? null : date(progress.current.takenAt)}
      />
      {progress.met ? (
        <Tile
          label={say({ key: "modules.goals.tile.status" })}
          value={say({ key: "modules.goals.met" })}
          sub={
            progress.firstMetAt === null
              ? null
              : say({
                  key: "modules.goals.tile.firstMet",
                  values: { date: date(progress.firstMetAt) },
                })
          }
          met
        />
      ) : (
        <Tile
          label={say({ key: "modules.goals.tile.toGo" })}
          value={
            progress.remaining === null
              ? say({ key: "modules.goals.tile.unknown" })
              : display.format(progress.remaining)
          }
          sub={
            // Met earlier but not now: said, so it isn't read as never met or as met now.
            progress.firstMetAt === null
              ? null
              : say({ key: "modules.goals.metBefore", values: { date: date(progress.firstMetAt) } })
          }
        />
      )}
      <Tile
        label={say({ key: "modules.goals.tile.deadline" })}
        value={
          goal.deadline === null
            ? say({ key: "modules.goals.tile.none" })
            : formatDate(instantAt(goal.deadline, null, prefs.timeZone), prefs)
        }
        sub={goal.deadlinePassed ? say({ key: "modules.goals.tile.passed" }) : null}
      />
      <Tile
        label={say({ key: closed ? "modules.goals.tile.period" : "modules.goals.tile.started" })}
        value={date(goal.createdAt)}
        sub={
          goal.closedAt === null
            ? null
            : say({ key: "modules.goals.tile.periodEnd", values: { date: date(goal.closedAt) } })
        }
      />
    </ul>
  );
}

interface TileProps {
  label: string;
  value: string;
  sub: string | null;
  /** Shown with an icon as well as colour, never colour alone. */
  met?: boolean;
}

function Tile({ label, value, sub, met = false }: TileProps) {
  const labelId = useId();
  return (
    <li
      aria-labelledby={labelId}
      className="border-border bg-surface flex flex-col gap-1 rounded-lg border p-4"
    >
      <p id={labelId} className="text-text-muted text-sm font-semibold">
        {label}
      </p>
      <p
        className={`flex items-center gap-1 text-xl font-bold tabular-nums ${met ? "text-success" : ""}`}
      >
        {met && <CircleCheck aria-hidden className="size-5" />}
        {value}
      </p>
      {sub !== null && <p className="text-text-muted text-sm">{sub}</p>}
    </li>
  );
}
