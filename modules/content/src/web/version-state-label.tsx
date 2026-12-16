import { useText } from "@wellkin/core/web";
import type { VersionState } from "../version-terms.ts";
import { type ContentText } from "./content-text.ts";

const LOOK: Record<VersionState, string> = {
  draft: "bg-warning-subtle text-text-strong",
  live: "bg-success-subtle text-text-strong",
  past: "bg-bg text-text-muted",
};

/**
 * A version's state as a tinted label; its text names the state, never colour alone. In a table
 * column it fills the column, so every row's label is the same width.
 */
export function VersionStateLabel({
  state,
  fill = false,
}: {
  state: VersionState;
  fill?: boolean;
}) {
  const text = useText();
  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-md px-3 text-sm font-semibold whitespace-nowrap ${fill ? "w-full justify-center" : ""} ${LOOK[state]}`}
    >
      {text({ key: `system.content.versionState.${state}` } satisfies ContentText)}
    </span>
  );
}
