/** Whether `text` has more than `max` characters, as a save counts them. */
export const isTooLong = (text: string, max: number): boolean =>
  Array.from(text.normalize("NFC").trim()).length > max;
