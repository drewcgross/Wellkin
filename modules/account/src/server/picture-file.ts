import { PICTURE_MAX_BYTES, PictureRule } from "../account-terms.ts";

const ascii = (bytes: Buffer, start: number, end: number) =>
  bytes.subarray(start, end).toString("latin1");

/**
 * Whether `bytes` is a WebP file: a RIFF container whose size field matches the file, of form
 * `WEBP`, whose first chunk is one of WebP's (`VP8 `, `VP8L` or `VP8X`).
 */
function isWebp(bytes: Buffer): boolean {
  return (
    bytes.length >= 16 &&
    ascii(bytes, 0, 4) === "RIFF" &&
    bytes.readUInt32LE(4) === bytes.length - 8 &&
    ascii(bytes, 8, 12) === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(ascii(bytes, 12, 16))
  );
}

/** Why an uploaded picture is refused, or null when the server may store it. */
export function pictureViolation(bytes: Buffer): PictureRule | null {
  if (bytes.length > PICTURE_MAX_BYTES) return PictureRule.TooLarge;
  return isWebp(bytes) ? null : PictureRule.NotWebp;
}
