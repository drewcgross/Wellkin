import type { ReactNode } from "react";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { useText } from "../text/text.tsx";

export interface NoMatchProps {
  /** Says nothing matches, in the module's words, already rendered. */
  message: string;
  /** Clears the search and every filter at once; offered while either narrows the list. */
  onClear?: (() => void) | undefined;
  /** The module's own ways out, such as widening what is browsed, before the reset. */
  children?: ReactNode;
}

const CLEAR_ALL: DescriptorOf<typeof coreCatalogue> = { key: "core.filters.clearAll" };

/**
 * In place of a searched or filtered list that holds nothing: says so, and offers the way back.
 * Only here is the search reset with the filters, in one action.
 */
export function NoMatch({ message, onClear, children }: NoMatchProps) {
  const text = useText();
  return (
    <div className="flex flex-col items-start gap-2 px-1">
      <p>{message}</p>
      {children}
      {onClear && (
        <Button variant="secondary" onClick={onClear}>
          {text(CLEAR_ALL)}
        </Button>
      )}
    </div>
  );
}
