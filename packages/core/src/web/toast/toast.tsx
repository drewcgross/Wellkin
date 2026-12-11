import { CircleAlert, CircleCheck, X } from "lucide-react";
import { createContext, useContext } from "react";
import { Toaster as SonnerToaster, toast as sonner } from "sonner";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { TextDescriptor } from "../../text/descriptor.ts";
import type { Catalogue, Translate } from "../../text/translator.ts";
import { cn } from "../cn.ts";

// A descriptor once its catalogue type is erased: toasts from every catalogue share one queue.
interface QueuedText {
  key: string;
  values?: object | undefined;
}
type ResolveText = (text: QueuedText) => string;

// Descriptors are resolved where toasts render, with the app's translator over every catalogue,
// so a module's /web package can raise a toast without holding a translator itself.
const ResolveTextContext = createContext<ResolveText | null>(null);

type CoreText = TextDescriptor<CoreCatalogue>;

// Spec #21: "Success auto-dismisses after about 5s. Errors are sticky."
const SUCCESS_DURATION_MS = 5_000;

// Under the 64px top bar (spec #21 app frame) with a 16px gap; 16px in from the right edge.
const OFFSET = { top: 80, right: 16 };

export interface ToasterProps<C extends CoreCatalogue> {
  /** Renders every toast's text; its catalogues must include core's (Dismiss, Retry, ...). */
  t: Translate<C>;
}

/**
 * Where mutation-outcome toasts appear: top-right under the top bar, in a polite live region.
 * Mount once in the app shell. Sonner's own stylesheet drops its motion under
 * `prefers-reduced-motion`.
 */
export function Toaster<C extends CoreCatalogue>({ t }: ToasterProps<C>) {
  // Toasts from every catalogue share sonner's one global queue, so a descriptor's catalogue type
  // is erased by the time it renders here. Each was type-checked against its own catalogue when
  // queued (see `toast`), and the translator still throws on a key no catalogue declares.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const translate = t as (key: string, values?: object) => string;
  const resolve: ResolveText = (text) => translate(text.key, text.values);
  return (
    <ResolveTextContext value={resolve}>
      <SonnerToaster
        position="top-right"
        offset={OFFSET}
        mobileOffset={OFFSET}
        customAriaLabel={resolve({ key: "core.toast.region" } satisfies CoreText)}
      />
    </ResolveTextContext>
  );
}

export interface ErrorToastOptions {
  /** Offers a Retry button that dismisses the toast and calls this. */
  onRetry?: () => void;
}

/**
 * Shows mutation outcomes. Text is a catalogue descriptor, never a raw string; pass a module's
 * catalogue type (`toast.success<typeof catalogue>(...)`) to type its keys.
 */
export const toast = {
  success<C extends Catalogue = CoreCatalogue>(text: TextDescriptor<C>): void {
    sonner.custom((id) => <ToastCard id={id} kind="success" text={text} />, {
      duration: SUCCESS_DURATION_MS,
    });
  },
  error<C extends Catalogue = CoreCatalogue>(
    text: TextDescriptor<C>,
    options: ErrorToastOptions = {},
  ): void {
    sonner.custom(
      (id) => <ToastCard id={id} kind="error" text={text} onRetry={options.onRetry} />,
      {
        duration: Number.POSITIVE_INFINITY,
      },
    );
  },
  dismissAll(): void {
    sonner.dismiss();
  },
};

interface ToastCardProps {
  id: string | number;
  kind: "success" | "error";
  text: QueuedText;
  onRetry?: (() => void) | undefined;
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

function ToastCard({ id, kind, text, onRetry }: ToastCardProps) {
  const resolve = useContext(ResolveTextContext);
  if (!resolve) throw new Error("A toast rendered outside <Toaster>");
  const say = (coreText: CoreText) => resolve(coreText);
  const { Icon, className, icon } = KIND[kind];
  return (
    <div
      className={cn(
        "text-text flex w-(--width) items-start gap-3 rounded-lg border p-3 shadow-md",
        className,
      )}
    >
      <Icon aria-hidden className={cn("mt-2.5 size-6 shrink-0", icon)} />
      <p className="flex-1 py-2.5">{resolve(text)}</p>
      {onRetry && (
        <button
          type="button"
          className="text-text min-h-11 min-w-11 rounded-lg px-2 font-semibold underline"
          onClick={() => {
            sonner.dismiss(id);
            onRetry();
          }}
        >
          {say({ key: "core.actions.retry" })}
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
