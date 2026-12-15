import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { FileCheck, PenLine } from "lucide-react";
import type { ContentMessages } from "../../messages.ts";

type ContentText = DescriptorOf<ContentMessages>;

/** Whether a version customizes an entry, as icon plus text, never colour alone. */
export function EntryStatusLabel({ customized }: { customized: boolean }) {
  const text = useText();
  const Icon = customized ? PenLine : FileCheck;
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-2 rounded-md px-3 text-sm font-semibold ${
        customized ? "bg-selected text-text-strong" : "bg-bg text-text-muted"
      }`}
    >
      <Icon aria-hidden className="size-4" />
      {text(
        (customized
          ? { key: "system.content.entries.customized" }
          : { key: "system.content.entries.default" }) satisfies ContentText,
      )}
    </span>
  );
}
