import { CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "../button/button.tsx";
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
  return <DelayedSpinner />;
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

function DelayedSpinner() {
  const text = useText();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className="grid min-h-80 place-items-center">
      <div role="status" aria-label={text({ key: "core.pageLoad.loading" } satisfies CoreText)}>
        <LoaderCircle aria-hidden className="text-primary size-8 animate-spin" />
      </div>
    </div>
  );
}
