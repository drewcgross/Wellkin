/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). Copy goes through a stand-in: the key is the final English. The build moves
// each string into the Training catalogue.
import type { TextDescriptor } from "@wellkin/core";
import { TextProvider, useText } from "@wellkin/core/web";
import { type ReactNode, useCallback } from "react";

export const t = (key: string): TextDescriptor => ({ key });

export function PrototypeText({ children }: { children: ReactNode }) {
  const parent = useText();
  const render = useCallback(
    (descriptor: TextDescriptor) => {
      try {
        const shown = parent(descriptor);
        return shown === descriptor.key ? descriptor.key : shown;
      } catch {
        return descriptor.key;
      }
    },
    [parent],
  );
  return <TextProvider render={render}>{children}</TextProvider>;
}
