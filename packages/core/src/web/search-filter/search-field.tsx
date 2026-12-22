import { X } from "lucide-react";
import { useId, useRef } from "react";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

export interface SearchFieldProps {
  /** Names the field, and shows inside it while it is empty: a search's purpose is plain. */
  label: TextDescriptor;
  value: string;
  /** Called as the user types, so results update without a search button. */
  onChange: (value: string) => void;
}

const CLEAR: DescriptorOf<typeof coreCatalogue> = { key: "core.search.clear" };

/**
 * A list's free-text search, full width, with a clear icon inside its end while it holds text.
 * Clearing, by the icon or Esc, leaves focus in the field, ready for another search. What the
 * search matches is the caller's.
 */
export function SearchField({ label, value, onChange }: SearchFieldProps) {
  const text = useText();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    onChange("");
    input.current?.focus();
  };

  return (
    <div className="grid">
      <label htmlFor={id} className="sr-only">
        {text(label)}
      </label>
      <input
        ref={input}
        id={id}
        type="search"
        value={value}
        placeholder={text(label)}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value !== "") {
            event.preventDefault();
            clear();
          }
        }}
        className={[
          "border-border-strong bg-surface text-text placeholder:text-text-muted col-start-1 row-start-1 min-h-11 w-full min-w-0 rounded-lg border ps-3 pe-11",
          // The browser's own clear button would sit beside this one.
          "[&::-webkit-search-cancel-button]:appearance-none",
        ].join(" ")}
      />
      {value !== "" && (
        <button
          type="button"
          aria-label={text(CLEAR)}
          onClick={clear}
          className="text-text-muted hover:text-text col-start-1 row-start-1 me-0.5 flex size-10 items-center justify-center self-center justify-self-end rounded-lg"
        >
          <X aria-hidden className="size-5" />
        </button>
      )}
    </div>
  );
}
