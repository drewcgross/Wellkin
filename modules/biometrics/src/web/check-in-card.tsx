import { useText } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { useBiometricsText } from "./biometrics-text.ts";
import { type CheckIn, checkInName } from "./check-ins-query.ts";
import { type Measure, measureName } from "./display.ts";

interface CheckInCardProps {
  checkIn: CheckIn;
  /** Every measure, to name the check-in's members. */
  measures: readonly Measure[];
  /** The card's actions, given the check-in's name for their accessible names. */
  renderActions: (name: string) => ReactNode;
}

/** A check-in as a list item: its name, its measures as chips, then its actions. */
export function CheckInCard({ checkIn, measures, renderActions }: CheckInCardProps) {
  const text = useText();
  const say = useBiometricsText();
  const name = checkInName(checkIn, text);
  const members = checkIn.members.flatMap((id) => {
    const measure = measures.find((known) => known.id === id);
    return measure ? [text(measureName(measure))] : [];
  });
  return (
    <li className="border-border bg-surface flex flex-col gap-3 rounded-xl border p-4">
      <h3 className="text-text-strong text-xl">{name}</h3>
      {members.length === 0 ? (
        <p className="text-text-muted">{say({ key: "modules.biometrics.checkIns.noMembers" })}</p>
      ) : (
        <ul
          aria-label={say({ key: "modules.biometrics.checkIns.membersOf", values: { name } })}
          className="flex flex-wrap gap-2"
        >
          {members.map((member) => (
            <li key={member} className="bg-selected/50 rounded-full px-3 py-1 text-sm">
              {member}
            </li>
          ))}
        </ul>
      )}
      {renderActions(name)}
    </li>
  );
}
