import { type SeriesMember, StepKind } from "../../routine/routine-document.ts";

/** a, b … z, aa, ab …: a series may hold more exercises than there are letters. */
export const letterOf = (index: number): string =>
  (index < 26 ? "" : letterOf(Math.floor(index / 26) - 1)) + String.fromCharCode(97 + (index % 26));

/** Each member with its letter under the series' number ("2a"); breaks and instructions have none. */
export function numbered<Member extends { kind: SeriesMember["kind"] }>(
  members: readonly Member[],
  number: number,
) {
  let exercises = 0;
  return members.map((member) => ({
    member,
    label: member.kind === StepKind.Exercise ? `${number}${letterOf(exercises++)}` : "",
  }));
}
