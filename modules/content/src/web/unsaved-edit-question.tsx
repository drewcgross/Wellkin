import { Button } from "@wellkin/core/web";
import { type KeyboardEvent, useEffect, useId, useRef } from "react";
import { type ContentText, useContentText } from "./content-text.ts";

export interface UnsavedEditQuestionProps {
  /** Keep editing, or Esc: the edit stays as it was. */
  onKeep: () => void;
  /** Discard edit: the edit is dropped and whatever asked goes ahead. */
  onDiscard: () => void;
}

/**
 * Asks, inside the page editor dock, whether to drop an edit that isn't saved yet. The dock isn't
 * modal, so the question takes the editor's place in it rather than opening a modal over the page.
 * Focus starts on Keep editing, the easy path; Esc answers with it too.
 */
export function UnsavedEditQuestion({ onKeep, onDiscard }: UnsavedEditQuestionProps) {
  const say = useContentText();
  const id = useId();
  const section = useRef<HTMLElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  // All of it in view, both answers included, wherever the dock was scrolled to.
  useEffect(() => {
    section.current?.scrollIntoView({ block: "nearest" });
    keep.current?.focus({ preventScroll: true });
  }, []);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    onKeep();
  };

  return (
    <section
      ref={section}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      className="border-border flex flex-col gap-3 rounded-lg border p-4"
      onKeyDown={onKeyDown}
    >
      <h3 id={`${id}-title`} className="text-lg font-semibold">
        {say({ key: "system.content.dock.unsavedTitle" } satisfies ContentText)}
      </h3>
      <p id={`${id}-description`}>
        {say({ key: "system.content.dock.unsavedDescription" } satisfies ContentText)}
      </p>
      <div className="flex flex-wrap justify-end gap-3">
        <Button ref={keep} variant="secondary" onClick={onKeep}>
          {say({ key: "system.content.dock.keepEditing" } satisfies ContentText)}
        </Button>
        <Button onClick={onDiscard}>
          {say({ key: "system.content.dock.discard" } satisfies ContentText)}
        </Button>
      </div>
    </section>
  );
}
