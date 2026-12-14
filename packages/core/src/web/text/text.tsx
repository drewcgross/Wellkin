import { createContext, type ReactNode, useContext } from "react";
import { coreCatalogue } from "../../text/core-catalogue.ts";
import { createTextRenderer, type RenderText } from "../../text/translator.ts";

// Core's bundled English, so primitives render without a provider; a module key then throws.
const TextContext = createContext<RenderText>(createTextRenderer({ bundled: coreCatalogue }));

/**
 * Supplies the renderer for every descriptor below it. The SPA passes one built from the merged
 * catalogue of core and every module: `createTextRenderer({ bundled: appCatalogue })`.
 */
export function TextProvider({ render, children }: { render: RenderText; children: ReactNode }) {
  return <TextContext value={render}>{children}</TextContext>;
}

/** Returns the function that renders a descriptor to its string in the current locale. */
export function useText(): RenderText {
  return useContext(TextContext);
}
