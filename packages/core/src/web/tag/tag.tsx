import { X } from "lucide-react";
import type { ReactNode } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

export interface TagRemove {
  /** Names what the button takes off ("Remove Home from your tags"). */
  label: TextDescriptor;
  onRemove: () => void;
  /** While a change saves: the button stays in place and focusable, and does nothing. */
  unavailable?: boolean;
}

export interface TagProps {
  /** The tag's name, as the user wrote it. */
  children: ReactNode;
  /** When given, the tag ends in a button that takes it off. */
  remove?: TagRemove;
}

/**
 * A short label the user put on something, such as a personal tag: a Soft Mint pill about a line
 * of text high, so a row of them sits level with the text around it. A removable tag ends in an X
 * whose button keeps the 44px target: its negative margins let the target reach past the pill
 * without making the pill taller. Place tags in a list with a small gap.
 */
export function Tag({ children, remove }: TagProps) {
  const text = useText();
  return (
    <span
      data-tag
      className="bg-accent-surface text-text inline-flex h-6 items-center rounded-full ps-2.5 pe-2.5 text-sm has-[button]:pe-0"
    >
      {children}
      {remove && (
        <button
          type="button"
          aria-label={text(remove.label)}
          aria-disabled={remove.unavailable || undefined}
          onClick={() => {
            if (!remove.unavailable) remove.onRemove();
          }}
          className="text-text-muted hover:text-text -my-2.5 -ms-2 -me-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full aria-disabled:cursor-not-allowed"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      )}
    </span>
  );
}
