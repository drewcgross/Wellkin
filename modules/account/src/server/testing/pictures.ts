// Test only: pictures as base64, the way the browser sends them.

/** The smallest lossless WebP: one pixel. */
export const WEBP_PIXEL = "UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";

/** A different one-pixel WebP, lossy, to replace the first. */
export const OTHER_WEBP_PIXEL = "UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";

/** One PNG pixel: a real image, but not WebP. */
export const PNG_PIXEL =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

/** A WebP header whose RIFF size doesn't match the file: the signature lies about its length. */
export const WEBP_WRONG_SIZE = (() => {
  const bytes = Buffer.from(WEBP_PIXEL, "base64");
  bytes.writeUInt32LE(bytes.length, 4);
  return bytes.toString("base64");
})();

/** A WebP signature padded to `size` bytes in all, with a RIFF size that matches. */
export function webpOfSize(size: number): string {
  const bytes = Buffer.alloc(size);
  bytes.write("RIFF", 0, "latin1");
  bytes.writeUInt32LE(size - 8, 4);
  bytes.write("WEBPVP8L", 8, "latin1");
  return bytes.toString("base64");
}

/** How getAvatar returns a stored picture. */
export const dataUrlOf = (base64: string) => `data:image/webp;base64,${base64}`;
