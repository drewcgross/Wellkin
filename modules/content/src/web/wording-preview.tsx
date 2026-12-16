import { DialogPart, NotificationKind, Presentation } from "@wellkin/core";
import { Button } from "@wellkin/core/web";
import { CircleAlert, CircleCheck, Volume2 } from "lucide-react";
import { useId } from "react";
import type { Entry } from "./entries-query.ts";
import { useContentText } from "./content-text.ts";

export interface WordingPreviewProps {
  entry: Pick<Entry, "presentation" | "dialog" | "notification">;
  /** The wording as it renders, with the parameters' sample values. */
  shown: string;
}

/**
 * Wording as its presentation type shows it: page text as text, a notification as its
 * notification, a dialog part in its place in a dialog, a validation message under an example
 * field, and screen-reader text as what a screen reader announces. Nothing in it acts.
 */
export function WordingPreview({ entry, shown }: WordingPreviewProps) {
  const { presentation } = entry;
  if (presentation === Presentation.Notification) {
    return <NotificationPreview kind={entry.notification?.kind} shown={shown} />;
  }
  if (presentation === Presentation.Dialog) {
    return <DialogPreview part={entry.dialog?.part} shown={shown} />;
  }
  if (presentation === Presentation.ValidationMessage) return <ValidationPreview shown={shown} />;
  if (presentation === Presentation.ScreenReaderText) return <ScreenReaderPreview shown={shown} />;
  return <p className="text-text-strong text-xl font-semibold whitespace-pre-wrap">{shown}</p>;
}

// Status is never colour alone: each kind has its icon and its name, as the app's toasts do.
const KIND = {
  [NotificationKind.Success]: {
    Icon: CircleCheck,
    className: "border-success bg-success-subtle",
    icon: "text-success",
    name: { key: "system.content.editor.previewSuccess" },
  },
  [NotificationKind.Error]: {
    Icon: CircleAlert,
    className: "border-error bg-error-subtle",
    icon: "text-error",
    name: { key: "system.content.editor.previewError" },
  },
} as const;

function NotificationPreview({
  kind,
  shown,
}: {
  kind: NotificationKind | undefined;
  shown: string;
}) {
  const say = useContentText();
  const { Icon, className, icon, name } = KIND[kind ?? NotificationKind.Success];
  return (
    <div className="flex flex-col gap-1">
      <p className="text-text-muted text-sm">{say(name)}</p>
      <div
        className={`text-text flex items-start gap-3 rounded-lg border p-3 shadow-md ${className}`}
      >
        <Icon aria-hidden className={`mt-0.5 size-6 shrink-0 ${icon}`} />
        <p className="flex-1 whitespace-pre-wrap">{shown}</p>
      </div>
    </div>
  );
}

function DialogPreview({ part, shown }: { part: DialogPart | undefined; shown: string }) {
  return (
    <div className="bg-text/10 rounded-lg p-4">
      <div className="bg-surface flex flex-col gap-3 rounded-xl p-4 shadow-lg">
        {part === DialogPart.Title && (
          <h4 className="text-xl font-bold whitespace-pre-wrap">{shown}</h4>
        )}
        {part === DialogPart.Description && <p className="whitespace-pre-wrap">{shown}</p>}
        {part === DialogPart.Action && (
          <Button disabled className="self-end disabled:cursor-default">
            {shown}
          </Button>
        )}
      </div>
    </div>
  );
}

function ValidationPreview({ shown }: { shown: string }) {
  const say = useContentText();
  const id = useId();
  return (
    <div className="bg-surface flex flex-col gap-1 rounded-lg p-3">
      <label htmlFor={id} className="font-semibold">
        {say({ key: "system.content.alsoShow.exampleField" })}
      </label>
      <input
        id={id}
        type="text"
        readOnly
        aria-invalid
        aria-describedby={`${id}-error`}
        className="border-error bg-surface min-h-11 w-full rounded-lg border-2 px-3"
      />
      <p id={`${id}-error`} className="text-error flex items-start gap-1 text-sm font-semibold">
        <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
        {shown}
      </p>
    </div>
  );
}

function ScreenReaderPreview({ shown }: { shown: string }) {
  const say = useContentText();
  return (
    <div className="flex flex-col gap-1">
      <p className="text-text-muted flex items-center gap-2 text-sm">
        <Volume2 aria-hidden className="size-4" />
        {say({ key: "system.content.editor.previewScreenReader" })}
      </p>
      <p className="whitespace-pre-wrap">{shown}</p>
    </div>
  );
}
