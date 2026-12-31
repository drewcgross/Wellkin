import { useEffect, useRef } from "react";
import { NavigationType } from "react-router";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";
import { ConfirmDialog } from "../confirm-dialog/confirm-dialog.tsx";
import { useText } from "../text/text.tsx";
import { useLeaveGuard } from "./leave-guards.tsx";

type CoreText = DescriptorOf<CoreCatalogue>;

export interface UnsavedChangesGuardProps {
  /** The form differs from what is saved. */
  dirty: boolean;
  /** The page the form is on, named in the warning: what the user would lose. */
  page: TextDescriptor;
}

const askBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

/**
 * Navigation state for leaving on purpose, such as Cancel or the page a save leads to: an explicit
 * discard or a kept change, so the guard lets it through without asking.
 */
export const LEAVE_ON_PURPOSE = { leaveOnPurpose: true } as const;

const leavesOnPurpose = (state: unknown) =>
  typeof state === "object" && state !== null && "leaveOnPurpose" in state;

/**
 * Asks before unsaved changes are lost: leaving for another page asks whether to discard them,
 * and so does closing or reloading the tab, through the browser's own prompt. A change of search
 * only, such as opening a dialog over the page, keeps the form and is let through, and so is a
 * navigation carrying `LEAVE_ON_PURPOSE`. Keep editing stays and returns focus to what was used to
 * leave. It shares the router's one blocker with every other guard under the same `LeaveGuards`,
 * and needs one above it.
 */
export function UnsavedChangesGuard({ dirty, page }: UnsavedChangesGuardProps) {
  const text = useText();
  const leftFrom = useRef<HTMLElement | null>(null);
  // Back and Forward go on only a moment after they are let through, so the dialog's closing then
  // must not hold the leave again.
  const isLeaving = useRef(false);
  const blocker = useLeaveGuard(({ currentLocation, nextLocation, historyAction }) => {
    // Back and Forward return to an entry with the state it was made with, so a page once left
    // on purpose would let them through; only a fresh navigation can be on purpose.
    const leaving =
      dirty &&
      currentLocation.pathname !== nextLocation.pathname &&
      (historyAction === NavigationType.Pop || !leavesOnPurpose(nextLocation.state));
    if (leaving) isLeaving.current = false;
    if (leaving && document.activeElement instanceof HTMLElement) {
      leftFrom.current = document.activeElement;
    }
    return leaving;
  });
  useEffect(() => {
    if (!dirty) return undefined;
    window.addEventListener("beforeunload", askBeforeUnload);
    return () => window.removeEventListener("beforeunload", askBeforeUnload);
  }, [dirty]);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => {
        if (!open && blocker.state === "blocked" && !isLeaving.current) blocker.reset();
      }}
      returnFocusTo={leftFrom}
      title={{ key: "core.unsavedChanges.title" } satisfies CoreText}
      description={
        {
          key: "core.unsavedChanges.description",
          values: { page: text(page) },
        } satisfies CoreText
      }
      confirmLabel={{ key: "core.unsavedChanges.discard" } satisfies CoreText}
      cancelLabel={{ key: "core.unsavedChanges.keepEditing" } satisfies CoreText}
      onConfirm={() => {
        isLeaving.current = true;
        blocker.proceed?.();
      }}
    />
  );
}
