import { useId } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";
import { FIELD_FLAG_CLASSES, FieldFlag } from "./field-look.ts";

/** What a field shows under its box, each linked to it as its accessible description. */
export interface FieldMessages {
  hint?: TextDescriptor | undefined;
  /** Shown inline and marks the field invalid; see `fieldErrorsFromFailure`. */
  error?: TextDescriptor | undefined;
  /** Shown in amber where the field is empty but needed; an error replaces it. */
  missing?: TextDescriptor | undefined;
}

/**
 * Ids and the flag for a field's messages, and the props that tie its control to them. Read in
 * order before the hint and message, when present: the value in words (`words`), then `context`.
 */
export function useFieldMessages(
  { hint, error, missing }: FieldMessages,
  { hasContext = false, hasWords = false } = {},
) {
  const id = useId();
  const message = error ?? missing;
  const ids = {
    field: id,
    words: `${id}-words`,
    context: `${id}-context`,
    hint: `${id}-hint`,
    message: `${id}-message`,
  };
  const describedBy =
    [hasWords && ids.words, hasContext && ids.context, hint && ids.hint, message && ids.message]
      .filter(Boolean)
      .join(" ") || undefined;
  const flag: FieldFlag | undefined = error
    ? FieldFlag.Invalid
    : missing
      ? FieldFlag.Missing
      : undefined;
  const controlProps = {
    id,
    "aria-describedby": describedBy,
    "aria-invalid": flag === FieldFlag.Invalid ? true : undefined,
    "data-missing": flag === FieldFlag.Missing ? true : undefined,
  };
  return { ids, flag, controlProps };
}

/** The hint, then the error or else the missing message, under a field. */
export function FieldMessageList({
  hint,
  error,
  missing,
  ids,
}: FieldMessages & { ids: { hint: string; message: string } }) {
  const text = useText();
  const message = error ?? missing;
  const flag = error ? FieldFlag.Invalid : FieldFlag.Missing;
  return (
    <>
      {hint && (
        <p id={ids.hint} className="text-text-muted text-sm">
          {text(hint)}
        </p>
      )}
      {message && (
        // Never colour alone: the message is text, beside an icon.
        <p
          id={ids.message}
          className={`${FIELD_FLAG_CLASSES[flag].text} flex items-start gap-1 text-sm font-semibold`}
        >
          <AlertIcon />
          {text(message)}
        </p>
      )}
    </>
  );
}

function AlertIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="mt-0.5 size-4 shrink-0"
      fill="currentColor"
    >
      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5h1.5v5h-1.5v-5Zm0 6.5h1.5v1.5h-1.5V11Z" />
    </svg>
  );
}
