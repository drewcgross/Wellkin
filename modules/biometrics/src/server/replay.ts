import { CapabilityError, ErrorCode } from "@wellkin/core";
import { type CapabilityContext, CreateOutcome, outcome } from "@wellkin/core/server";

// How every Biometrics create answers an id already stored: its creates are idempotent on the
// id the client makes (recordings, custom measurements, check-ins, tracking groups).

/**
 * The answer to a create whose id `stored` already has, owned by `ownerId`. Another user's is
 * not_found, as anything of theirs is; the user's own is replayed when it still holds what was
 * sent (`same`), and is otherwise a conflict, including one changed or deleted since.
 */
export async function replayOrConflict<T>(
  ctx: CapabilityContext<"user">,
  stored: { ownerId: string | null; what: string },
  same: () => boolean | Promise<boolean>,
  output: () => T | Promise<T>,
) {
  if (stored.ownerId !== ctx.userId) {
    throw new CapabilityError(ErrorCode.NotFound, `No such ${stored.what}`);
  }
  if (!(await same())) {
    throw new CapabilityError(ErrorCode.Conflict, `A different ${stored.what} already has this id`);
  }
  return outcome(CreateOutcome.Replayed, await output());
}

/** Whether two lists of measurement ids hold the same ids in the same order. */
export const sameMembers = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((member, index) => member === b[index]);
