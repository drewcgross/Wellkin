import { FormField, type FormFieldProps } from "@wellkin/core/web";
import { useState } from "react";
import type { Entry } from "./target-entry.ts";

type DraftFieldProps<Value> = Omit<
  FormFieldProps,
  "value" | "defaultValue" | "onChange" | "error" | "chars"
> & {
  /** The value in the draft, as it reads once tidied. */
  shown: string;
  /** Text typed before that can't be used, kept in the draft. */
  invalidText: string | undefined;
  read: (typed: string) => Entry<Value>;
  /** The value read, once the user leaves the field or presses Enter. */
  onValue: (value: Value) => void;
  /** Text that can't be used, as typed. */
  onUnusable: (typed: string) => void;
  /** The characters it has room for, `"value"` for as many as it holds; none fills its column. */
  chars?: number | "value" | undefined;
  /** The least it has room for when `chars` is `"value"`. */
  leastChars?: number | undefined;
};

/**
 * A number or a few words, read when the user leaves the field, as a time field does it. What
 * can't be used stays as typed, with why.
 */
export function DraftField<Value>({
  shown,
  invalidText,
  read,
  onValue,
  onUnusable,
  onBlur,
  onKeyDown,
  chars,
  leastChars = 2,
  ...field
}: DraftFieldProps<Value>) {
  const [typed, setTyped] = useState<string | null>(null);
  const kept = invalidText ?? shown;
  const text = typed ?? kept;
  const tidy = () => {
    if (typed === null) return;
    setTyped(null);
    if (typed === kept) return;
    const entry = read(typed);
    if ("error" in entry) onUnusable(typed);
    else onValue(entry.value);
  };
  const problem = invalidText === undefined ? null : read(invalidText);
  return (
    <FormField
      autoComplete="off"
      {...field}
      chars={chars === "value" ? Math.max(text.length, leastChars) : chars}
      value={text}
      onChange={(event) => setTyped(event.target.value)}
      onBlur={(event) => {
        tidy();
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") tidy();
        onKeyDown?.(event);
      }}
      error={problem !== null && "error" in problem ? problem.error : undefined}
    />
  );
}
