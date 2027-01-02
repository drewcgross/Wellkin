import { FailedResult } from "@wellkin/client";
import { type CapabilityFailure, ErrorCode } from "@wellkin/core";
import { useRef } from "react";

/** What the server said went wrong, or null when nothing came back from it. */
export const failureIn = (error: unknown): CapabilityFailure | null =>
  error instanceof FailedResult ? error.failure : null;

/** Whether a save that ended as `failed` may be stored all the same: its reply may be lost. */
const mayBeStored = (failed: CapabilityFailure | null) =>
  failed === null || failed.code === ErrorCode.Internal || failed.code === ErrorCode.Unavailable;

/** How a kind of item is stored whole, under an id its creator makes. */
export interface Storage<Sent, Stored> {
  nextId: () => string;
  create: (id: string, sent: Sent) => Promise<Stored>;
  /** Saves over the version `over`. */
  edit: (id: string, over: number, sent: Sent) => Promise<Stored>;
  read: (id: string) => Promise<Stored>;
  /** Whether `stored` holds what `sent` asks for. */
  holds: (stored: Stored, sent: Sent) => boolean;
  /** Whether a conflict is about something other than the item's own version. */
  isAboutAnother?: (failed: CapabilityFailure) => boolean;
}

/** A change to a stored item. */
interface Change<Stored> {
  /** Makes it over the version `over`. */
  make: (over: number) => Promise<Stored>;
  /** Whether `stored` has it. */
  isIn: (stored: Stored) => boolean;
}

/**
 * Stores an editor's draft, as a new item or over the version it opened. A create sent again keeps
 * its id, so it is stored once, with what changed since. A save or other change stored though its
 * reply was lost is known by its version and what it holds, so the next goes over it, but never
 * over someone else's.
 */
export function useStoring<Sent, Stored extends { version: number }>({
  nextId,
  create,
  edit,
  read,
  holds,
  isAboutAnother,
}: Storage<Sent, Stored>) {
  const newId = useRef<string | null>(null);
  /**
   * The tries that may be stored though nothing said so, since the last one that was answered: the
   * version each was sent over, 0 for a new item, and whether an item has what it asked for.
   */
  const unanswered = useRef<{ over: number; isIn: (stored: Stored) => boolean }[]>([]);

  /** Makes `change` over the version `over`, remembering it while it may be stored unsaid. */
  const send = async (over: number, { make, isIn }: Change<Stored>) => {
    try {
      return await make(over);
    } catch (error) {
      if (mayBeStored(failureIn(error))) {
        // Earlier ones stay: this one may not be stored, and then one of them is what is there.
        unanswered.current = [...unanswered.current, { over, isIn }];
      }
      throw error;
    }
  };

  /** Makes `change` to the item `id` over `version`, or over what an unanswered try left there. */
  const changeOver = async (id: string, version: number, change: Change<Stored>) => {
    try {
      return await send(version, change);
    } catch (error) {
      const failed = failureIn(error);
      // Deleted since an earlier try stored it: the next one starts anew.
      if (failed?.code === ErrorCode.NotFound) newId.current = null;
      if (failed?.code !== ErrorCode.Conflict || isAboutAnother?.(failed)) throw error;
      const stored = await read(id);
      // The very next version, as that try asked. With any other step between them someone
      // else's change went over it, even one that put it back.
      const isLeft = unanswered.current.some(
        (tried) => stored.version === tried.over + 1 && tried.isIn(stored),
      );
      if (!isLeft) throw error;
      return send(stored.version, change);
    }
  };

  return {
    /** Stores `sent` over `opened`, the item as last saved; null for a new one. */
    store: (opened: { id: string; version: number } | null, sent: Sent) => {
      const id = opened?.id ?? (newId.current ??= nextId());
      return changeOver(id, opened?.version ?? 0, {
        make: (over) => (over === 0 ? create(id, sent) : edit(id, over, sent)),
        isIn: (stored) => holds(stored, sent),
      });
    },
    /** Makes another `change` to `opened`, which a save may find stored unsaid, or it a save. */
    change: (opened: { id: string; version: number }, change: Change<Stored>) =>
      changeOver(opened.id, opened.version, change),
    /** Forgets the tries: one was answered, or another version was taken over them. */
    settled: () => {
      unanswered.current = [];
    },
    /** The id a new item was first sent under. */
    idSent: () => newId.current,
  };
}
