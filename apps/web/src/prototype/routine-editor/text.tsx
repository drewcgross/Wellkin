/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295). Prototype copy and the add action every variant uses.
import type { TextDescriptor } from "@wellkin/core";
import { TextProvider, useText } from "@wellkin/core/web";
import { type ReactNode, useCallback } from "react";

// ---------- text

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

/** Core's add action, as a plain function of its text (prototype copy is not in the catalogue). */
export function AddLink({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-primary inline-flex min-h-11 items-center gap-1 self-start font-semibold hover:underline hover:underline-offset-4"
    >
      <span aria-hidden className="text-lg leading-none">
        +
      </span>
      {children}
    </button>
  );
}
