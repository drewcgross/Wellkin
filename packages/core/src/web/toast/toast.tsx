import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Toaster as SonnerToaster, toast as sonner } from "sonner";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, RenderText, TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { keepOnTop } from "../dialog/open-modals.ts";
import { useText } from "../text/text.tsx";

type CoreText = DescriptorOf<CoreCatalogue>;

// Spec #21: "Success auto-dismisses after about 5s. Errors are sticky."
const SUCCESS_DURATION_MS = 5_000;

// Under the 64px top bar (spec #21 app frame) with a 16px gap; 16px in from the right edge.
const OFFSET = { top: 80, right: 16 };

/**
 * Where mutation-outcome toasts appear: top-right under the top bar, in a polite live region.
 * Mount once in the app shell, inside the app's `TextProvider` and any wording it replaces for
 * part of the app (content preview, the page editor): toasts render here, in that wording, so a
 * module's /web package can raise one without holding a renderer itself. Sonner's own stylesheet drops its
 * motion under `prefers-reduced-motion`. They show over an open sheet or dialog, and work there:
 * its box moves into it, toasts and all.
 */
export function Toaster() {
  const text = useText();
  const [box] = useState(() => {
    const element = document.createElement("div");
    // Over the page and the sheet or dialog it is in, and placed on the screen, not in them: a
    // sheet that slides in would otherwise take it along.
    element.popover = "manual";
    element.className = "fixed m-0 size-0 overflow-visible border-0 bg-transparent p-0";
    return element;
  });
  useLayoutEffect(() => keepOnTop(box), [box]);
  return createPortal(
    <SonnerToaster
      position="top-right"
      offset={OFFSET}
      mobileOffset={OFFSET}
      customAriaLabel={text({ key: "core.toast.region" } satisfies CoreText)}
    />,
    box,
  );
}

/**
 * The one button a toast can offer beside Dismiss. It dismisses the toast and calls `run`; its
 * label comes from `kind`, so the same action reads the same on every toast:
 * - `retry`: a change failed and can be sent again.
 * - `reload`: a `conflict`: someone else changed it first, so the page reloads their version.
 * - `undo`: a change made at once, without confirmation, that can be taken back (retiring a routine).
 */
export interface ToastAction {
  kind: "retry" | "reload" | "undo";
  run: () => void;
}

export interface ToastOptions {
  /**
   * Renders the text in place of the Toaster's renderer, which sits outside any wording replaced
   * for part of the app: the page editor shows a notification in its draft's wording.
   */
  render?: RenderText;
  action?: ToastAction;
  /**
   * Names what the toast is about. A later toast about the same thing takes its place, so an old
   * failure never stands beside the success that followed it.
   */
  about?: string;
}

/** The toast shown about each thing named. */
const latest = new Map<string, string | number>();

function dismissAbout(about: string): void {
  const last = latest.get(about);
  latest.delete(about);
  if (last !== undefined) sonner.dismiss(last);
}

function show(
  kind: "success" | "error",
  text: TextDescriptor,
  { about, ...options }: ToastOptions,
  duration: number,
): void {
  if (about !== undefined) dismissAbout(about);
  const forget = ({ id }: { id: string | number }) => {
    if (about !== undefined && latest.get(about) === id) latest.delete(about);
  };
  const shown = sonner.custom(
    (id) => <ToastCard id={id} kind={kind} text={text} about={about} {...options} />,
    { duration, onDismiss: forget, onAutoClose: forget },
  );
  if (about !== undefined) latest.set(about, shown);
}

/**
 * Shows mutation outcomes. Text is a catalogue descriptor, never a raw string; type it with
 * `DescriptorOf<typeof catalogue>` where it is created.
 */
export const toast = {
  success(text: TextDescriptor, options: ToastOptions = {}): void {
    show("success", text, options, SUCCESS_DURATION_MS);
  },
  error(text: TextDescriptor, options: ToastOptions = {}): void {
    show("error", text, options, Number.POSITIVE_INFINITY);
  },
  /** Takes away the last toast about `about`, as when what it reports is tried again. */
  dismiss(about: string): void {
    dismissAbout(about);
  },
  dismissAll(): void {
    latest.clear();
    sonner.dismiss();
  },
};

const ACTION_LABEL = {
  retry: { key: "core.actions.retry" },
  reload: { key: "core.actions.reload" },
  undo: { key: "core.actions.undo" },
} as const satisfies Record<ToastAction["kind"], CoreText>;

interface ToastCardProps {
  id: string | number;
  kind: "success" | "error";
  text: TextDescriptor;
  action?: ToastAction | undefined;
  about?: string | undefined;
  render?: RenderText | undefined;
}

// Status is never colour alone: each kind has its own icon shape beside the text.
const KIND = {
  success: {
    Icon: CircleCheck,
    className: "border-success bg-success-subtle",
    icon: "text-success",
  },
  error: { Icon: CircleAlert, className: "border-error bg-error-subtle", icon: "text-error" },
} as const;

function ToastCard({ id, kind, text, action, about, render: renderText }: ToastCardProps) {
  const render = useText();
  const say = (coreText: CoreText) => render(coreText);
  const { Icon, className, icon } = KIND[kind];
  // It can still be pressed as it fades, once it was acted on or a later one took its place.
  const isOver = () => about !== undefined && latest.get(about) !== id;
  return (
    <div
      className={cn(
        // Sonner sets its own system font on the list around the card, and narrows the list on phones.
        "font-body text-text flex w-full max-w-(--width) items-start gap-3 rounded-lg border p-3 shadow-md",
        className,
      )}
    >
      <Icon aria-hidden className={cn("mt-2.5 size-6 shrink-0", icon)} />
      <p className="flex-1 py-2.5">{(renderText ?? render)(text)}</p>
      {action && (
        <button
          type="button"
          className="text-text min-h-11 min-w-11 rounded-lg px-2 font-semibold underline"
          onMouseDown={(event) => {
            // Focus would go with it.
            if (isOver()) event.preventDefault();
          }}
          onClick={() => {
            const isWorthNothing = isOver();
            sonner.dismiss(id);
            if (!isWorthNothing) action.run();
          }}
        >
          {say(ACTION_LABEL[action.kind])}
        </button>
      )}
      <button
        type="button"
        aria-label={say({ key: "core.actions.dismiss" })}
        className="text-text-muted hover:text-text inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg"
        onClick={() => sonner.dismiss(id)}
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  );
}
