import { CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "../button/button.tsx";
import { cn } from "../cn.ts";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

type CoreText = DescriptorOf<CoreCatalogue>;

// Spec #21: "Loading: delayed (300ms) centred spinner", so a fast load never flashes one.
const SPINNER_DELAY_MS = 300;

/** The part of a TanStack Query result a page load needs; a `useQuery` result satisfies it. */
export type PageQuery<T> = ({ status: "success"; data: T } | { status: "pending" | "error" }) & {
  refetch: () => unknown;
};

export interface PageLoadProps<T> {
  query: PageQuery<T>;
  /** Renders the page once its data has loaded. */
  children: (data: T) => ReactNode;
}

/**
 * The shared whole-page loading and failure states: every page renders its content through this
 * so all pages behave the same while loading. No skeletons.
 */
export function PageLoad<T>({ query, children }: PageLoadProps<T>) {
  if (query.status === "success") return children(query.data);
  if (query.status === "error") return <LoadFailed onTryAgain={() => query.refetch()} />;
  return <DelayedSpinner className="min-h-80" />;
}

// Stands in for the page's own heading, so the page keeps exactly one h1.
function LoadFailed({ onTryAgain }: { onTryAgain: () => void }) {
  const text = useText();
  const say = (coreText: CoreText) => text(coreText);
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <CircleAlert aria-hidden className="text-error size-8" />
      <h1 className="text-xl font-bold">{say({ key: "core.pageLoad.failed" })}</h1>
      <p className="text-text-muted max-w-sm">{say({ key: "core.pageLoad.dataSafe" })}</p>
      <Button variant="secondary" onClick={onTryAgain}>
        <RefreshCw aria-hidden className="size-5" />
        {say({ key: "core.actions.tryAgain" })}
      </Button>
    </div>
  );
}

/**
 * The shared loading state: a centred spinner, shown only once loading has taken 300ms. A page's
 * part that loads on its own, such as a dashboard section, uses it in its content's place, sized
 * by `className` to the room the content is expected to take.
 */
export function DelayedSpinner({ className }: { className?: string }) {
  const text = useText();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  // The room is held from the start, so the spinner's arrival moves nothing.
  return (
    <div className={cn("grid place-items-center", className)}>
      {visible ? (
        <div role="status" aria-label={text({ key: "core.pageLoad.loading" } satisfies CoreText)}>
          <LoaderCircle aria-hidden className="text-primary size-8 animate-spin" />
        </div>
      ) : null}
    </div>
  );
}
