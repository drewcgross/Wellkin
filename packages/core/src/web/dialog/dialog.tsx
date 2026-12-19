import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";
import { useModal } from "./use-modal.ts";

export interface DialogProps {
  /** The dialog's heading and accessible name, already rendered. */
  title: string;
  /** A line under the heading saying what the dialog does, which also describes it. */
  description?: string | undefined;
  /** Close, Esc or a phone's Back was chosen; the owner stops rendering the dialog. */
  onClose: () => void;
  /**
   * The content holds changes not yet saved. Close, Esc and Back then ask first, inside the dialog,
   * whether to discard them. The content's own Cancel is an explicit discard and closes at once.
   */
  unsaved?: boolean | undefined;
  /** The dialog's content, its actions included; none while it loads. */
  children?: ReactNode;
}

type CoreText = DescriptorOf<typeof coreCatalogue>;
const CLOSE: CoreText = { key: "core.actions.close" };

/**
 * A modal box centred over the current page, open while rendered, for a focused, infrequent edit.
 * A native modal `<dialog>`, so the page behind is inert, Tab stays inside, and focus returns to
 * what opened it.
 */
export function Dialog({ title, description, onClose, unsaved = false, children }: DialogProps) {
  const text = useText();
  const id = useId();
  const [asking, setAsking] = useState(false);
  const keepEditing = useRef<HTMLButtonElement>(null);
  /** Where focus was when the question was asked, so Keep editing puts it back. */
  const askedFrom = useRef<Element | null>(null);

  // Incidental closing: Close, Esc or Back. While the question shows, Esc and Back answer it with
  // Keep editing, so a second press never drops the changes.
  function requestClose() {
    if (asking) resume();
    else if (unsaved) {
      askedFrom.current = document.activeElement;
      setAsking(true);
    } else onClose();
  }
  const modal = useModal(requestClose);

  function resume() {
    setAsking(false);
  }

  useEffect(() => {
    if (asking) keepEditing.current?.focus();
    else if (askedFrom.current instanceof HTMLElement) {
      askedFrom.current.focus();
      askedFrom.current = null;
    }
  }, [asking]);

  return (
    <dialog
      {...modal}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      className="bg-surface text-text backdrop:bg-text/50 m-auto flex max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] flex-col gap-6 overflow-y-auto rounded-xl p-6 shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2 id={`${id}-title`} className="text-text-strong text-2xl font-bold">
            {title}
          </h2>
          {description && (
            <p id={`${id}-description`} className="text-text-muted">
              {description}
            </p>
          )}
        </div>
        {/* Hidden, not unmounted, while asking, so Keep editing can give it focus back. */}
        <Button
          variant="link"
          className={`text-text-muted hover:text-text -mt-2 -mr-3 shrink-0 ${asking ? "hidden" : ""}`}
          aria-label={text(CLOSE)}
          onClick={requestClose}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {/* Hidden, not unmounted, while asking: Keep editing returns to the changes as they were. */}
      <div className={asking ? "hidden" : "contents"}>{children}</div>
      {asking && (
        <section aria-labelledby={`${id}-ask`} className="flex flex-col gap-4">
          <h3 id={`${id}-ask`} className="text-xl">
            {text({ key: "core.unsavedChanges.title" } satisfies CoreText)}
          </h3>
          <p>{text({ key: "core.unsavedChanges.inDialog" } satisfies CoreText)}</p>
          <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
            <Button ref={keepEditing} variant="secondary" onClick={resume}>
              {text({ key: "core.unsavedChanges.keepEditing" } satisfies CoreText)}
            </Button>
            <Button onClick={onClose}>
              {text({ key: "core.unsavedChanges.discard" } satisfies CoreText)}
            </Button>
          </div>
        </section>
      )}
    </dialog>
  );
}
