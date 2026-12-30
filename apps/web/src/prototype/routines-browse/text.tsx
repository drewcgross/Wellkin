/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296). Prototype copy (English as the key: it isn't in a catalogue) and the three
// widths the boards draw: 1440 ("wide", from 1280), 820 ("mid", from 640) and 390 ("phone").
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

export type Width = "wide" | "mid" | "phone";

const WIDE = "(min-width: 1280px)";
const MID = "(min-width: 640px)";

export function widthNow(): Width {
  return matchMedia(WIDE).matches ? "wide" : matchMedia(MID).matches ? "mid" : "phone";
}

function subscribe(change: () => void) {
  const lists = [matchMedia(WIDE), matchMedia(MID)];
  lists.forEach((l) => l.addEventListener("change", change));
  return () => lists.forEach((l) => l.removeEventListener("change", change));
}

export function useWidth(): Width {
  return useSyncExternalStore(subscribe, widthNow);
}
