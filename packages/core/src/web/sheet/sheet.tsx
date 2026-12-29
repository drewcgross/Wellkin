import { X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";
import { useModal } from "../dialog/use-modal.ts";
import { useUnsavedQuestion } from "../dialog/use-unsaved-question.tsx";

interface SheetBaseProps {
  /** The sheet's heading and accessible name, already rendered (it may hold user text). */
  title: string;
  /** A line under the heading saying what the sheet is for, which also describes it. */
  description?: string | undefined;
  /** Close or Esc was chosen; the owner stops rendering the sheet. */
  onClose: () => void;
  /**
   * The content holds changes not yet saved. Close and Esc then ask first, inside the sheet,
   * whether to discard them. The content's own Cancel is an explicit discard and closes at once.
   */
  unsaved?: boolean | undefined;
  /** A quiet action on the whole sheet, beside its heading and before Close, such as Clear filters. */
  action?: ReactNode;
  /**
   * The sheet's own finishing actions, such as Done: pinned under the content, which scrolls
   * above them, and at the foot of the screen even when the content is short.
   */
  footer?: ReactNode;
  children: ReactNode;
}

export type SheetProps = SheetBaseProps &
  (
    | {
        /** Along the right edge (the default), or rising from the foot of the screen. */
        placement?: "side" | undefined;
        /**
         * Below this width the sheet fills the screen: 640 (the default, a phone) or 1280, which
         * keeps it full screen on a tablet, its content in a centred column.
         */
        fullScreenBelow?: 640 | 1280 | undefined;
      }
    | {
        /**
         * Rising from the foot of the screen, as tall as its content up to most of the screen,
         * for a short look at one thing on a phone, such as an item's preview.
         */
        placement: "bottom";
        fullScreenBelow?: never;
      }
  );

const CLOSE: DescriptorOf<typeof coreCatalogue> = { key: "core.actions.close" };

const MOTION = "motion-safe:transition-transform motion-safe:duration-200 starting:translate-y-8";

/**
 * Each layout's classes. The header's bottom padding leaves room for the close button's focus
 * ring, so content pinned to the top of the scrolling area never covers it.
 */
const LAYOUTS = {
  side: {
    dialog:
      "inset-0 h-dvh max-h-dvh sm:left-auto sm:max-w-xl sm:shadow-lg xl:max-w-2xl sm:starting:translate-x-8 sm:starting:translate-y-0",
    grabber: false,
    header: "gap-4 px-6 pt-6 pb-1",
    title: "text-3xl",
    actions: "-mt-1 -mr-3",
    close: "text-text-muted hover:text-text",
    content: "flex-1 pt-5 pb-6",
    column: "px-6",
    footer: "flex-wrap items-center justify-end gap-3 px-6 py-4",
  },
  tablet: {
    dialog:
      "inset-0 h-dvh max-h-dvh xl:left-auto xl:max-w-2xl xl:shadow-lg xl:starting:translate-x-8 xl:starting:translate-y-0",
    grabber: false,
    header:
      "gap-4 px-6 pt-6 pb-1 sm:max-xl:border-border sm:max-xl:items-center sm:max-xl:border-b sm:max-xl:py-3",
    title: "text-3xl sm:max-xl:text-2xl",
    actions: "-mt-1 -mr-3 sm:max-xl:m-0",
    close: "text-text-muted hover:text-text sm:max-xl:text-text",
    content: "flex-1 pt-5 pb-6 sm:max-xl:pt-3",
    column: "px-6 sm:max-xl:mx-auto sm:max-xl:max-w-220",
    footer: "flex-wrap items-center justify-end gap-3 px-6 py-4 sm:max-xl:py-3",
  },
  bottom: {
    dialog:
      "inset-x-0 top-auto bottom-0 h-auto max-h-[78dvh] rounded-t-2xl shadow-[0_-8px_32px_color-mix(in_oklab,var(--wk-text)_20%,transparent)] sm:mx-auto sm:max-w-xl",
    grabber: true,
    header: "gap-3 px-5 pt-3 pb-1",
    title: "text-2xl",
    actions: "",
    close: "",
    content: "pt-3 pb-4",
    column: "px-5",
    footer: "flex-col px-5 pt-3 pb-4",
  },
};

/**
 * A modal panel over the current page, open while rendered: full screen on a phone (or, with
 * `fullScreenBelow={1280}`, on a tablet too), along the right edge on a wider screen; or, with
 * `placement="bottom"`, rising from the foot of the screen. Esc or Close closes it. A native modal
 * `<dialog>`, so the page behind is inert, Tab stays inside, and focus returns to what opened it.
 */
export function Sheet({
  title,
  description,
  onClose,
  unsaved = false,
  action,
  footer,
  placement = "side",
  fullScreenBelow = 640,
  children,
}: SheetProps) {
  const text = useText();
  const id = useId();
  const { asking, requestClose, question } = useUnsavedQuestion(unsaved, onClose);
  const modal = useModal(requestClose);
  const look =
    LAYOUTS[placement === "bottom" ? "bottom" : fullScreenBelow === 1280 ? "tablet" : "side"];

  return (
    <dialog
      {...modal}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      className={`bg-surface text-text backdrop:bg-text/50 fixed m-0 flex w-full max-w-full flex-col p-0 ${MOTION} ${look.dialog}`}
    >
      {look.grabber && (
        <div aria-hidden className="bg-border-strong mx-auto mt-2 h-1 w-10 shrink-0 rounded-full" />
      )}
      <div className={`flex items-start justify-between ${look.header}`}>
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className={`text-text-strong font-bold ${look.title}`}>
            {title}
          </h2>
          {description && (
            <p id={`${id}-description`} className="text-text-muted">
              {description}
            </p>
          )}
        </div>
        {/* Hidden, not unmounted, while asking, so Keep editing can give it focus back. */}
        <div
          className={`flex shrink-0 items-center gap-2 ${look.actions} ${asking ? "hidden" : ""}`}
        >
          {action}
          <Button
            variant="link"
            className={look.close}
            aria-label={text(CLOSE)}
            onClick={requestClose}
          >
            <X aria-hidden className="size-5" />
          </Button>
        </div>
      </div>
      <div className={`min-h-0 overflow-y-auto ${look.content}`}>
        <div className={look.column}>
          {/* Hidden, not unmounted, while asking: Keep editing returns to the changes as they were. */}
          <div className={asking ? "hidden" : "contents"}>{children}</div>
          {question}
        </div>
      </div>
      {footer && (
        <div
          className={`border-border flex shrink-0 border-t ${look.footer} ${asking ? "hidden" : ""}`}
        >
          {footer}
        </div>
      )}
    </dialog>
  );
}
