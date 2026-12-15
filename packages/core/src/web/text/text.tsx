import { createContext, type ReactNode, useContext, useMemo } from "react";
import { coreCatalogue } from "../../text/core-catalogue.ts";
import type { Wording } from "../../text/owner-wording.ts";
import { createTextRenderer, type RenderText } from "../../text/translator.ts";

/** Builds the renderer with `owner`'s customized wording replaced by `wording`. */
export type WithOwnerWording = (owner: string, wording: Wording) => RenderText;

interface TextContextValue {
  render: RenderText;
  withOwnerWording?: WithOwnerWording | undefined;
}

// Core's bundled English, so primitives render without a provider; a module key then throws.
const TextContext = createContext<TextContextValue>({
  render: createTextRenderer({ bundled: coreCatalogue }),
});

export interface TextProviderProps {
  render: RenderText;
  /**
   * How to render with one owner's customizations replaced, for `OwnerWordingProvider` below.
   * Without it, that provider changes nothing.
   */
  withOwnerWording?: WithOwnerWording | undefined;
  children: ReactNode;
}

/**
 * Supplies the renderer for every descriptor below it. The SPA passes one built from the merged
 * catalogue of core and every module: `createTextRenderer({ bundled: appCatalogue })`.
 */
export function TextProvider({ render, withOwnerWording, children }: TextProviderProps) {
  const value = useMemo(() => ({ render, withOwnerWording }), [render, withOwnerWording]);
  return <TextContext value={value}>{children}</TextContext>;
}

/** One owner's customized wording, to render in place of what the enclosing provider renders. */
export interface OwnerWording {
  owner: string;
  wording: Wording;
}

/**
 * Renders everything below it with `replacing.owner`'s customized wording replaced by
 * `replacing.wording`, and every other owner's as the enclosing `TextProvider` renders it; with
 * `replacing` null, exactly as that provider does. Content preview uses it to show one version's
 * wording on the administrator's client only. It stays mounted either way, so starting or ending
 * a replacement never remounts the page below.
 */
export function OwnerWordingProvider({
  replacing,
  children,
}: {
  replacing: OwnerWording | null;
  children: ReactNode;
}) {
  const outer = useContext(TextContext);
  const value = useMemo(
    () =>
      replacing && outer.withOwnerWording
        ? { ...outer, render: outer.withOwnerWording(replacing.owner, replacing.wording) }
        : outer,
    [outer, replacing],
  );
  return <TextContext value={value}>{children}</TextContext>;
}

/** Returns the function that renders a descriptor to its string in the current locale. */
export function useText(): RenderText {
  return useContext(TextContext).render;
}
