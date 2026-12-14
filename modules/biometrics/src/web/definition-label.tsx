import type { TextDescriptor } from "@wellkin/core";
import { useText } from "@wellkin/core/web";

/**
 * Labels a reading assessed under an earlier definition of its measure (spec #51 "UI"), e.g.
 * "Earlier scale, 0 to 5"; nothing for one under the current definition.
 */
export function DefinitionLabel({ label }: { label: TextDescriptor | null }) {
  const text = useText();
  if (!label) return null;
  return (
    <span className="border-border-strong text-text rounded-md border px-1.5 text-sm">
      {text(label)}
    </span>
  );
}
