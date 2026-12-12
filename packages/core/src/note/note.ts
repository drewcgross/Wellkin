// A free-text note on a record (a reading's note, a goal's closing note), shared so every module
// and form applies the same rule: trimmed, empty is no note, at most NOTE_MAX_LENGTH characters.

/** A note's maximum, in characters (code points), not UTF-16 units. */
export const NOTE_MAX_LENGTH = 500;

/** Trimmed; an empty note is no note. */
export function normalizeNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

/** Whether a note fits once normalized, counted in characters (code points). */
export function noteFits(note: string | null | undefined): boolean {
  const normalized = normalizeNote(note);
  return normalized === null || Array.from(normalized).length <= NOTE_MAX_LENGTH;
}
