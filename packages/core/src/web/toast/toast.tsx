import { CircleAlert, CircleCheck, X } from "lucide-react";
import { Toaster as SonnerToaster, toast as sonner } from "sonner";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, RenderText, TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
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
 * motion under `prefers-reduced-motion`.
 */
export function Toaster() {
  const text = useText();
  return (
    <SonnerToaster
      position="top-right"
      offset={OFFSET}
      mobileOffset={OFFSET}
      customAriaLabel={text({ key: "core.toast.region" } satisfies CoreText)}
    />
  );
}

export interface SuccessToastOptions {
  /** Renders the text in place of the Toaster's renderer, as for `toast.error`. */
  render?: RenderText;
  /** Offers an Undo button that dismisses the toast and calls this: for a change made at once,
   * without confirmation, that can be taken back (retiring a routine). */
  onUndo?: () => void;
}

export interface ErrorToastOptions {
  /** Renders the text in place of the Toaster's renderer, as for `toast.success`. */
  render?: RenderText;
  /** Offers a Retry button that dismisses the toast and calls this. */
  onRetry?: () => void;
  /** Offers a Reload button instead, for a `conflict`: dismisses the toast and calls this. */
  onReload?: () => void;
}

/**
 * Shows mutation outcomes. Text is a catalogue descriptor, never a raw string; type it with
 * `DescriptorOf<typeof catalogue>` where it is created.
 */
export const toast = {
  /**
   * `render` renders `text` in place of the Toaster's renderer, which sits outside any wording
   * replaced for part of the app: the page editor shows a notification in its draft's wording.
   */
  success(text: TextDescriptor, { render, onUndo }: SuccessToastOptions = {}): void {
    const action: ToastAction | undefined = onUndo
      ? { label: { key: "core.actions.undo" }, run: onUndo }
      : undefined;
    sonner.custom(
      (id) => <ToastCard id={id} kind="success" text={text} action={action} render={render} />,
      { duration: SUCCESS_DURATION_MS },
    );
  },
  error(text: TextDescriptor, options: ErrorToastOptions = {}): void {
    sonner.custom(
      (id) => (
        <ToastCard
          id={id}
          kind="error"
          text={text}
          action={actionFrom(options)}
          render={options.render}
        />
      ),
      {
        duration: Number.POSITIVE_INFINITY,
      },
    );
  },
  dismissAll(): void {
    sonner.dismiss();
  },
};

interface ToastAction {
  label: CoreText;
  run: () => void;
}

function actionFrom({ onRetry, onReload }: ErrorToastOptions): ToastAction | undefined {
  if (onReload) return { label: { key: "core.actions.reload" }, run: onReload };
  if (onRetry) return { label: { key: "core.actions.retry" }, run: onRetry };
  return undefined;
}

interface ToastCardProps {
  id: string | number;
  kind: "success" | "error";
  text: TextDescriptor;
  action?: ToastAction | undefined;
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

function ToastCard({ id, kind, text, action, render: renderText }: ToastCardProps) {
  const render = useText();
  const say = (coreText: CoreText) => render(coreText);
  const { Icon, className, icon } = KIND[kind];
  return (
    <div
      className={cn(
        "text-text flex w-(--width) items-start gap-3 rounded-lg border p-3 shadow-md",
        className,
      )}
    >
      <Icon aria-hidden className={cn("mt-2.5 size-6 shrink-0", icon)} />
      <p className="flex-1 py-2.5">{(renderText ?? render)(text)}</p>
      {action && (
        <button
          type="button"
          className="text-text min-h-11 min-w-11 rounded-lg px-2 font-semibold underline"
          onClick={() => {
            sonner.dismiss(id);
            action.run();
          }}
        >
          {say(action.label)}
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
