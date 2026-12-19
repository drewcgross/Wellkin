import { useEffect, useId, useRef, useState } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

type CoreText = DescriptorOf<typeof coreCatalogue>;

/**
 * Incidental closing (Close, Esc or a phone's Back) of a modal that may hold unsaved changes. With
 * changes, `requestClose` asks first, inside the modal: show `question` in place of the content,
 * which stays mounted but hidden while `asking`, so Keep editing returns to it as it was. While
 * the question shows, Esc and Back answer it with Keep editing, so a second press never drops the
 * changes. Discard calls `onClose`.
 */
export function useUnsavedQuestion(unsaved: boolean, onClose: () => void) {
  const text = useText();
  const id = useId();
  const [asking, setAsking] = useState(false);
  const keepEditing = useRef<HTMLButtonElement>(null);
  /** Where focus was when the question was asked, so Keep editing puts it back. */
  const askedFrom = useRef<Element | null>(null);

  function requestClose() {
    if (asking) setAsking(false);
    else if (unsaved) {
      askedFrom.current = document.activeElement;
      setAsking(true);
    } else onClose();
  }

  useEffect(() => {
    if (asking) keepEditing.current?.focus();
    else if (askedFrom.current instanceof HTMLElement) {
      askedFrom.current.focus();
      askedFrom.current = null;
    }
  }, [asking]);

  const question = asking && (
    <section aria-labelledby={`${id}-ask`} className="flex flex-col gap-4">
      <h3 id={`${id}-ask`} className="text-xl">
        {text({ key: "core.unsavedChanges.title" } satisfies CoreText)}
      </h3>
      <p>{text({ key: "core.unsavedChanges.inDialog" } satisfies CoreText)}</p>
      <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
        <Button ref={keepEditing} variant="secondary" onClick={() => setAsking(false)}>
          {text({ key: "core.unsavedChanges.keepEditing" } satisfies CoreText)}
        </Button>
        <Button onClick={onClose}>
          {text({ key: "core.unsavedChanges.discard" } satisfies CoreText)}
        </Button>
      </div>
    </section>
  );

  return { asking, requestClose, question };
}
