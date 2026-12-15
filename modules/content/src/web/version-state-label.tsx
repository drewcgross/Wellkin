import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { CircleCheck, FilePen, History, type LucideIcon } from "lucide-react";
import type { ContentMessages } from "../../messages.ts";
import type { VersionState } from "../version-terms.ts";

type ContentText = DescriptorOf<ContentMessages>;

const LOOK: Record<VersionState, { Icon: LucideIcon; className: string }> = {
  draft: { Icon: FilePen, className: "bg-warning-subtle text-text-strong" },
  live: { Icon: CircleCheck, className: "bg-success-subtle text-text-strong" },
  past: { Icon: History, className: "bg-bg text-text-muted" },
};

/** A version's state as icon plus text, never colour alone. */
export function VersionStateLabel({ state }: { state: VersionState }) {
  const text = useText();
  const { Icon, className } = LOOK[state];
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-2 rounded-md px-3 text-sm font-semibold ${className}`}
    >
      <Icon aria-hidden className="size-4" />
      {text({ key: `system.content.versionState.${state}` } satisfies ContentText)}
    </span>
  );
}
