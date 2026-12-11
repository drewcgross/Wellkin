import { createClient } from "@wellkin/client";
import type { CapabilityFailure, Result } from "@wellkin/core";

// In dev the client sends the dev user chosen in the toolbar; production has no dev user.
export const client = createClient(import.meta.env.DEV ? { devUserStorage: localStorage } : {});

/** A failure Result, thrown so TanStack Query puts the query in its error state. */
export class FailedResult extends Error {
  override readonly name = "FailedResult";
  readonly failure: CapabilityFailure;

  constructor(failure: CapabilityFailure) {
    super(failure.message);
    this.failure = failure;
  }
}

/** The value of an ok Result; a failure throws `FailedResult`. */
export async function valueOf<T>(result: Promise<Result<T>>): Promise<T> {
  const settled = await result;
  if (!settled.ok) throw new FailedResult(settled.error);
  return settled.value;
}
