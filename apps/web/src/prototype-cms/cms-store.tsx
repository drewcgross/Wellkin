// PROTOTYPE (CMS, throwaway): the CMS's override source, in memory only (no persistence; reload
// wipes it). It is registered as the one override `TextSource` in front of the bundled catalogue,
// exactly the seam spec #20 left for a CMS module, so every screen, toast and dialog renders the
// draft text live.
import { createTextRenderer, type RenderText } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { type ReactNode, useMemo, useSyncExternalStore } from "react";
import { appCatalogue } from "../../modules.ts";

interface CmsState {
  /** key -> the deployment's own ICU message. What a CMS module would store and serve. */
  overrides: Record<string, string>;
  /** In-place variant: the docked editor is open. */
  dockOpen: boolean;
  /** The key the editor has focused; the in-place variant highlights it on the page. */
  selected: string | null;
}

let state: CmsState = { overrides: {}, dockOpen: false, selected: null };
const listeners = new Set<() => void>();

function update(patch: Partial<CmsState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

export const cms = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setOverride(key: string, message: string | null) {
    const { [key]: _, ...rest } = state.overrides;
    update({ overrides: message === null ? rest : { ...rest, [key]: message } });
  },
  resetAll: () => update({ overrides: {} }),
  setDockOpen: (dockOpen: boolean) => update({ dockOpen }),
  select: (selected: string | null) => update({ selected }),
};

export function useCms(): CmsState {
  return useSyncExternalStore(cms.subscribe, cms.get);
}

/**
 * Every key rendered since the page loaded, with its last output. Written during render, so it is
 * a plain map that notifies nobody; the in-place editor polls it.
 */
export const rendered = new Map<string, string>();

/** Fallbacks the resolver reported: an override that is not valid ICU at render time. */
export const invalidAtRender = new Set<string>();

/** The app's TextProvider, with the CMS's overrides in front of the bundled English. */
export function CmsTextProvider({ children }: { children: ReactNode }) {
  const { overrides } = useCms();
  const render = useMemo<RenderText>(() => {
    const inner = createTextRenderer({
      bundled: appCatalogue,
      overrides: [{ id: "prototype-cms", messages: overrides }],
      // Finding: spec #20's resolver warns "missing" for every key an override source lacks. A
      // CMS overrides a handful of keys, so "missing" is the normal case and must not warn.
      warn: (fallback) => {
        if (fallback.reason === "invalid") invalidAtRender.add(fallback.key);
      },
    });
    return (descriptor) => {
      const output = inner(descriptor);
      rendered.set(descriptor.key, output);
      return output;
    };
  }, [overrides]);
  return <TextProvider render={render}>{children}</TextProvider>;
}
