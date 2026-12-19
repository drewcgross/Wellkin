import { X } from "lucide-react";
import { type ComponentPropsWithoutRef, type ReactNode, type Ref, useId } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { useText } from "../text/text.tsx";

export interface ContextualPanelProps
  extends Omit<ComponentPropsWithoutRef<"aside">, "children" | "className" | "aria-labelledby"> {
  /** Names the panel's work ("Page editor"): its heading and accessible name. */
  heading: TextDescriptor;
  /** What the panel works on, under the heading ("Owner: Biometrics"). */
  subject?: ReactNode;
  /** The close button's accessible name, naming the panel ("Close page editor"). */
  closeLabel: TextDescriptor;
  onClose: () => void;
  /** The heading, for focus to return to when a task inside the panel ends. */
  headingRef?: Ref<HTMLHeadingElement> | undefined;
  children: ReactNode;
}

/**
 * Supporting work beside the page, both staying usable: not modal, so focus moves freely between
 * the panel and the page. On a wide screen it sits at the page's side, as tall as the page; on a
 * narrow one, where there is no room beside, it sits along the bottom over the page, at most 60%
 * of the screen high, so the page above stays in view and usable; what the page has under it is
 * reached by closing the panel. Its heading and Close stay in view as its content scrolls.
 */
export function ContextualPanel({
  heading,
  subject,
  closeLabel,
  onClose,
  headingRef,
  children,
  ...rest
}: ContextualPanelProps) {
  const text = useText();
  const id = useId();
  return (
    <aside
      {...rest}
      aria-labelledby={id}
      className="border-border bg-surface fixed inset-x-0 bottom-0 z-10 flex max-h-[60dvh] flex-col gap-4 overflow-y-auto border-t p-5 shadow-lg lg:static lg:max-h-none lg:w-96 lg:shrink-0 lg:border-t-0 lg:border-l lg:shadow-none"
    >
      <div className="bg-surface sticky top-0 z-10 -mx-5 -mt-5 flex items-start justify-between gap-2 px-5 pt-5 pb-1">
        <div className="flex flex-col gap-1">
          <h2
            id={id}
            ref={headingRef}
            tabIndex={-1}
            className="text-text-strong text-2xl font-bold"
          >
            {text(heading)}
          </h2>
          {subject && <p className="text-text-muted">{subject}</p>}
        </div>
        <Button
          variant="link"
          className="text-text-muted hover:text-text -mt-1 -mr-3 shrink-0"
          aria-label={text(closeLabel)}
          onClick={onClose}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {children}
    </aside>
  );
}
