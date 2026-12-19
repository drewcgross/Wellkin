import { CircleAlert, CloudOff, LoaderCircle, RefreshCw } from "lucide-react";
import { Component, type ReactNode, Suspense, useEffect, useId, useState } from "react";
import { ErrorCode } from "../../capability/result.ts";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { TextLink } from "../link/text-link.tsx";
import { useText } from "../text/text.tsx";

type CoreText = DescriptorOf<CoreCatalogue>;

// As for a page: a fast load never flashes a spinner.
const SPINNER_DELAY_MS = 300;

export interface DashboardCardFrameProps {
  /** The card's heading, already rendered. */
  title: string;
  /**
   * The card's full page, usually its module's. The title links there, so the card has one way in
   * beside the links its own summary holds.
   */
  to?: string | undefined;
  /**
   * Called by Try again before the card renders again, e.g. TanStack Query's
   * `QueryErrorResetBoundary` reset, so the card's failed queries fetch afresh.
   */
  onReset?: () => void;
  /** The module's card component. */
  children: ReactNode;
}

/**
 * Core's frame around one dashboard card (spec #21 "Dashboard cards"): a titled region that
 * contains the card's loading and failure states, so one failing module never breaks Home. A
 * failed read whose code is `unavailable` (the module is dark) shows the unavailable state;
 * anything else thrown shows the error state with Try again.
 */
export function DashboardCardFrame({ title, to, onReset, children }: DashboardCardFrameProps) {
  const titleId = useId();
  return (
    // Full height, so cards side by side in a row line up.
    <section
      aria-labelledby={titleId}
      className="border-border bg-surface flex h-full flex-col gap-4 rounded-lg border p-6"
    >
      <h2 id={titleId} className="text-xl">
        {to === undefined ? (
          title
        ) : (
          <TextLink to={to} chevron>
            {title}
          </TextLink>
        )}
      </h2>
      <CardBoundary onReset={onReset}>
        <Suspense fallback={<CardSpinner />}>{children}</Suspense>
      </CardBoundary>
    </section>
  );
}

/** Core's empty state for a card with nothing to summarise yet; the module supplies the text. */
export function DashboardCardEmpty({ children }: { children: ReactNode }) {
  return <p className="text-text-muted">{children}</p>;
}

interface BoundaryProps {
  onReset: (() => void) | undefined;
  children: ReactNode;
}

// React catches render errors only in a class component's lifecycle methods.
class CardBoundary extends Component<BoundaryProps, { error: unknown }> {
  override state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  override render() {
    const { error } = this.state;
    if (error === null) return this.props.children;
    if (failureCodeOf(error) === ErrorCode.Unavailable) return <CardUnavailable />;
    return (
      <CardFailed
        onTryAgain={() => {
          this.props.onReset?.();
          this.setState({ error: null });
        }}
      />
    );
  }
}

/** The Result code a failed capability read carries (the client's `FailedResult`), if any. */
function failureCodeOf(error: unknown): unknown {
  if (typeof error !== "object" || error === null || !("failure" in error)) return undefined;
  const { failure } = error;
  return typeof failure === "object" && failure !== null && "code" in failure
    ? failure.code
    : undefined;
}

function CardUnavailable() {
  const text = useText();
  return (
    <p className="text-text-muted flex items-center gap-2">
      <CloudOff aria-hidden className="size-5 shrink-0" />
      {text({ key: "core.card.unavailable" } satisfies CoreText)}
    </p>
  );
}

function CardFailed({ onTryAgain }: { onTryAgain: () => void }) {
  const text = useText();
  const say = (coreText: CoreText) => text(coreText);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <p className="flex items-center gap-2">
        <CircleAlert aria-hidden className="text-error size-5 shrink-0" />
        {say({ key: "core.card.failed" })}
      </p>
      <Button variant="secondary" onClick={onTryAgain}>
        <RefreshCw aria-hidden className="size-5" />
        {say({ key: "core.actions.tryAgain" })}
      </Button>
    </div>
  );
}

function CardSpinner() {
  const text = useText();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div role="status" aria-label={text({ key: "core.pageLoad.loading" } satisfies CoreText)}>
      <LoaderCircle aria-hidden className="text-primary size-6 animate-spin" />
    </div>
  );
}
