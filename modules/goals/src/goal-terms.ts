// The Goals vocabulary shared by the module's server and web halves (spec #21 "Goals module").

/** What a goal aims at. v1 has reach-a-value goals; recurring goals get their own kind later. */
export const GoalKind = { Reach: "reach" } as const;
export type GoalKind = (typeof GoalKind)[keyof typeof GoalKind];

/** Which side of the target meets it. Stored explicitly and fixed at creation. */
export const Direction = { AtMost: "at_most", AtLeast: "at_least" } as const;
export type Direction = (typeof Direction)[keyof typeof Direction];

/** The only stored states. "Met" and "deadline passed" are derived facts, never states. */
export const GoalState = { Active: "active", Closed: "closed" } as const;
export type GoalState = (typeof GoalState)[keyof typeof GoalState];

/** Whether `value` meets a target of `target` in `direction`; both in one unit. */
export function meetsTarget(direction: Direction, target: number, value: number): boolean {
  return direction === Direction.AtMost ? value <= target : value >= target;
}
