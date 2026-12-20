import type { Capabilities } from "@wellkin/client";
import {
  type DateDisplay,
  type DescriptorOf,
  instantAt,
  type QuantityDisplay,
} from "@wellkin/core";
import { useDateAsOf, useText } from "@wellkin/core/web";
import { useId } from "react";
import type { GoalsMessages } from "../../messages.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type GoalEvent = Capabilities["modules.goals.goalHistory"]["output"]["items"][number];

export interface GoalTimelineProps {
  /** Newest first, as `goalHistory` returns them. */
  events: readonly GoalEvent[];
  display: QuantityDisplay;
  /** The user's calendar and date format. */
  prefs: DateDisplay;
}

/** How the goal evolved, newest first: created, each target or deadline change, closed. */
export function GoalTimeline({ events, display, prefs }: GoalTimelineProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const titleId = useId();
  const writeDate = useDateAsOf(prefs);
  const deadline = (date: string | null) =>
    date === null
      ? say({ key: "modules.goals.tile.none" })
      : writeDate(instantAt(date, null, prefs.timeZone));

  function describe(event: GoalEvent): { title: string; detail: string | null } {
    switch (event.kind) {
      case "created":
        return { title: say({ key: "modules.goals.history.created" }), detail: null };
      case "target_changed":
        return {
          title: say({
            key: "modules.goals.history.targetChanged",
            values: { from: display.format(event.from), to: display.format(event.to) },
          }),
          detail: null,
        };
      case "deadline_changed":
        return {
          title: say({
            key: "modules.goals.history.deadlineChanged",
            values: { from: deadline(event.from), to: deadline(event.to) },
          }),
          detail: null,
        };
      case "closed":
        return { title: say({ key: "modules.goals.history.closed" }), detail: event.note };
      default:
        throw new Error("Unknown goal event");
    }
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h3 id={titleId} className="text-xl font-semibold">
        {say({ key: "modules.goals.history.title" })}
      </h3>
      <ol className="border-border ml-2 flex flex-col gap-4 border-l-2 pl-6 text-sm">
        {events.map((event) => {
          const { title, detail } = describe(event);
          return (
            // One change makes at most one event of each kind.
            <li key={`${event.at}-${event.kind}`}>
              <p className="font-semibold">{title}</p>
              {detail !== null && <p>{detail}</p>}
              <p className="text-text-muted">{writeDate(event.at)}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
