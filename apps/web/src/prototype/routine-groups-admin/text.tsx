/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). Prototype copy (English as the key: it isn't in a catalogue), and the page
// widths the boards change at: a phone up to 640px, narrow (sheets, 2 diagrams) below 1180px.
import type { TextDescriptor } from "@wellkin/core";
import { TextProvider, useText } from "@wellkin/core/web";
import { type ReactNode, useCallback, useSyncExternalStore } from "react";

export const t = (key: string): TextDescriptor => ({ key });

export function PrototypeText({ children }: { children: ReactNode }) {
  const parent = useText();
  const render = useCallback(
    (descriptor: TextDescriptor) => {
      try {
        return parent(descriptor);
      } catch {
        return descriptor.key;
      }
    },
    [parent],
  );
  return <TextProvider render={render}>{children}</TextProvider>;
}

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (change) => {
      const list = matchMedia(query);
      list.addEventListener("change", change);
      return () => list.removeEventListener("change", change);
    },
    () => matchMedia(query).matches,
  );
}

export const WIDE = "(min-width: 1180px)";
export const useWidth = () => ({
  phone: useMedia("(max-width: 640px)"),
  small: !useMedia(WIDE),
});
