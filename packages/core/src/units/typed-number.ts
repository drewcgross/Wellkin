/** Commas between groups of three digits, as the app writes "2,204". */
const GROUPED = /^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/;
/** A decimal comma counts only where it can't be setting thousands apart: "7,5", "0,125". */
const PLAIN = /^(?:\d+|\d*\.\d+|\d*,\d{1,2}|0?,\d+)$/;

/**
 * The number typed as `text`: digits, with a decimal point or comma, or commas between thousands.
 * Anything else is `undefined`, never read as some other number.
 */
export function readNumber(text: string): number | undefined {
  if (GROUPED.test(text)) return Number(text.replaceAll(",", ""));
  return PLAIN.test(text) ? Number(text.replace(",", ".")) : undefined;
}
