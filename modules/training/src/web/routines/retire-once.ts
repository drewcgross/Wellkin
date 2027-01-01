import { ErrorCode } from "@wellkin/core";
import { isFailure } from "../is-failure.ts";

interface Retirable {
  version: number;
  retiredAt: string | null;
}

/**
 * What `change` stores over the version `over`. One refused as a conflict may have been made
 * already, by an earlier try whose reply was lost: then it is what `read` finds, the very next
 * version, as asked.
 */
export async function retireOnce<Item extends Retirable>({
  action,
  over,
  change,
  read,
}: {
  action: "retire" | "restore";
  over: number;
  change: () => Promise<Item>;
  read: () => Promise<Item>;
}): Promise<Item> {
  try {
    return await change();
  } catch (error) {
    if (!isFailure(error, ErrorCode.Conflict)) throw error;
    const now = await read().catch(() => null);
    const isDone = now?.version === over + 1 && (now.retiredAt !== null) === (action === "retire");
    if (!isDone) throw error;
    return now;
  }
}
