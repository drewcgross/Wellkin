import { z } from "zod";

/** Options of a user-text field. */
export interface UserTextOptions {
  /** Its maximum, in characters (code points, not UTF-16 units), after normalizing. */
  max?: number;
  /** A multi-line field also accepts newlines, carriage returns and tabs. */
  multiLine?: boolean;
}

// C0 and C1 control characters and DEL (Unicode category Cc). Zero-width joiners and
// non-joiners are format characters (Cf), so they stay allowed: some scripts and emoji need them.
const CONTROL = /\p{Cc}/u;
const CONTROL_EXCEPT_LINE_BREAKS_AND_TABS = /(?![\t\n\r])\p{Cc}/u;
// Bidirectional embeddings and overrides (U+202A–U+202E) and isolates (U+2066–U+2069) can make
// text display in an order other than the one it is stored in.
const BIDI_CONTROL = /[‪-‮⁦-⁩]/u;

/**
 * Text a user typed, as every capability input and form takes it: normalized to NFC and trimmed,
 * blank is absent (`undefined`), and control and bidirectional control characters are rejected.
 * Rendered as text, never as HTML.
 */
export function userText({ max, multiLine = false }: UserTextOptions = {}) {
  const control = multiLine ? CONTROL_EXCEPT_LINE_BREAKS_AND_TABS : CONTROL;
  return z.string().transform((typed, issues): string | undefined => {
    const text = typed.normalize("NFC").trim();
    if (text === "") return undefined;
    if (control.test(text)) {
      issues.addIssue({ code: "custom", message: "Contains a control character" });
      return z.NEVER;
    }
    if (BIDI_CONTROL.test(text)) {
      issues.addIssue({ code: "custom", message: "Contains a bidirectional control character" });
      return z.NEVER;
    }
    if (max !== undefined && Array.from(text).length > max) {
      issues.addIssue({
        code: "too_big",
        origin: "string",
        maximum: max,
        inclusive: true,
        message: `Longer than ${max} characters`,
      });
      return z.NEVER;
    }
    return text;
  });
}
