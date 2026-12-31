import { Button } from "@wellkin/core/web";
import { X } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { type TrainingText, useTrainingText } from "../../training-text.ts";

/**
 * What is beside the group's form, as tall as the page at most: its heading and foot stay in view
 * as the rest scrolls.
 */
export function SideCard({
  label,
  above,
  title,
  heading,
  close,
  onClose,
  header,
  footer,
  isFullHeight = false,
  children,
}: {
  label: TrainingText;
  /** Above the title: the way back. */
  above?: ReactNode;
  title: string;
  /** The title, which can take focus. */
  heading: RefObject<HTMLHeadingElement | null>;
  close: TrainingText;
  onClose: () => void;
  /** Under the title, and always in view with it. */
  header?: ReactNode;
  footer?: ReactNode;
  /** Keeps its height as a search narrows what it lists. */
  isFullHeight?: boolean;
  children: ReactNode;
}) {
  const say = useTrainingText();
  return (
    <aside
      aria-label={say(label)}
      className={`border-border bg-surface sticky top-5 flex w-88 shrink-0 flex-col self-start rounded-2xl border ${isFullHeight ? "h-[calc(100dvh-7rem)]" : "max-h-[calc(100dvh-7rem)]"}`}
    >
      <div className="border-border flex flex-col gap-2 border-b px-4 pt-4 pb-3">
        {above}
        <div className="flex items-start justify-between gap-2">
          <h2
            ref={heading}
            tabIndex={-1}
            className="min-w-0 rounded-sm pt-2 text-xl break-words outline-offset-2"
          >
            {title}
          </h2>
          <Button
            variant="link"
            className="text-text-muted hover:text-text size-11 shrink-0 justify-center"
            aria-label={say(close)}
            onClick={onClose}
          >
            <X aria-hidden className="size-5" />
          </Button>
        </div>
        {header}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4">{children}</div>
      {footer && <div className="border-border border-t px-4 py-3">{footer}</div>}
    </aside>
  );
}
