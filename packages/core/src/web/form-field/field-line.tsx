import { createContext, type ReactNode, useContext } from "react";

const InLine = createContext(false);

/** Whether a field sits in a `FieldLine`, so its messages go under the line. */
export const useIsInLine = () => useContext(InLine);

/**
 * Fields side by side, each as wide as its value, wrapping where they must. Their messages go
 * under them all, over the line's width: an error neither widens its field nor moves the others.
 */
export function FieldLine({
  isLabelled = false,
  children,
}: {
  /** Each field has its label over it, so they stand further apart. */
  isLabelled?: boolean;
  children: ReactNode;
}) {
  return (
    <InLine value>
      <div
        className={`flex flex-wrap items-start gap-x-(--line-gap) gap-y-2 ${isLabelled ? "[--line-gap:1rem]" : "[--line-gap:0.75rem]"}`}
      >
        {children}
      </div>
    </InLine>
  );
}

/** A field's messages under its line. They add nothing to the line's width, the gap included. */
export function UnderLine({ children }: { children: ReactNode }) {
  return (
    <div className="relative start-(--line-gap) order-last -ms-(--line-gap) flex w-0 min-w-full flex-col gap-1">
      {children}
    </div>
  );
}
