/** How an idempotent create ended (spec #21 "Identity and concurrency"). Not a failure. */
export const CreateOutcome = { Created: "created", Replayed: "replayed" } as const;
export type CreateOutcome = (typeof CreateOutcome)[keyof typeof CreateOutcome];

/** A handler's value together with its create outcome, which the dispatcher puts in `meta`. */
export class Outcome<T> {
  readonly kind: CreateOutcome;
  readonly value: T;

  constructor(kind: CreateOutcome, value: T) {
    this.kind = kind;
    this.value = value;
  }
}

/** Returned by a create handler: `created` when it stored something new, else `replayed`. */
export function outcome<T>(kind: CreateOutcome, value: T): Outcome<T> {
  return new Outcome(kind, value);
}
