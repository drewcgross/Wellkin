import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

export interface SheetProps {
  /** The sheet's heading and accessible name, already rendered (it may hold user text). */
  title: string;
  /** A line under the heading saying what the sheet is for, which also describes it. */
  description?: string | undefined;
  /** Close or Esc was chosen; the owner stops rendering the sheet. */
  onClose: () => void;
  children: ReactNode;
}

const CLOSE: DescriptorOf<typeof coreCatalogue> = { key: "core.actions.close" };

/**
 * A modal panel over the current page, open while rendered: full screen on a phone, along the
 * right edge on a wider screen. Esc or Close closes it. A native modal `<dialog>`, so the page
 * behind is inert, Tab stays inside, and focus returns to what opened it.
 */
export function Sheet({ title, description, onClose, children }: SheetProps) {
  const text = useText();
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      // The dialog is already out of the document here, so the browser can't restore focus.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      // Esc is handled here as well as by the browser's cancel (a phone's Back), so it works the
      // same whatever sends it. Either way the owner decides: it stops rendering the sheet.
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={[
        "bg-surface text-text fixed inset-0 m-0 flex h-dvh max-h-dvh w-full max-w-full flex-col p-0",
        "backdrop:bg-text/50 sm:left-auto sm:max-w-xl sm:shadow-lg xl:max-w-2xl",
        "motion-safe:transition-transform motion-safe:duration-200",
        "starting:translate-y-8 sm:starting:translate-x-8 sm:starting:translate-y-0",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-4 px-6 pt-6">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="text-text-strong text-3xl font-bold">
            {title}
          </h2>
          {description && (
            <p id={`${id}-description`} className="text-text-muted">
              {description}
            </p>
          )}
        </div>
        <Button
          variant="link"
          className="text-text-muted hover:text-text -mt-1 -mr-3 shrink-0"
          aria-label={text(CLOSE)}
          onClick={onClose}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
    </dialog>
  );
}
