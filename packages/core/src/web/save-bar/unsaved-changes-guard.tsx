import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";
import { ConfirmDialog } from "../confirm-dialog/confirm-dialog.tsx";
import { useText } from "../text/text.tsx";

type CoreText = DescriptorOf<CoreCatalogue>;

export interface UnsavedChangesGuardProps {
  /** The form differs from what is saved. */
  dirty: boolean;
  /** The page the form is on, named in the warning: what the user would lose. */
  page: TextDescriptor;
}

const askBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

/**
 * Asks before unsaved changes are lost: leaving for another page asks whether to discard them,
 * and so does closing or reloading the tab, through the browser's own prompt. A change of search
 * only, such as opening a dialog over the page, keeps the form and is let through. Keep editing
 * stays and returns focus to what was used to leave.
 */
export function UnsavedChangesGuard({ dirty, page }: UnsavedChangesGuardProps) {
  const text = useText();
  const leftFrom = useRef<HTMLElement | null>(null);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    const leaving = dirty && currentLocation.pathname !== nextLocation.pathname;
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
        if (!open && blocker.state === "blocked") blocker.reset();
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
      onConfirm={() => blocker.proceed?.()}
    />
  );
}
