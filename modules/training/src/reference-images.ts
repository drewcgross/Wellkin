// Reference images' limits, shared by the capabilities and the browser that checks a file before
// it is uploaded, so both state and enforce the same ones (#240).

/** The most reference images one exercise holds. */
export const MAX_REFERENCE_IMAGES = 5;

/** The largest file the user may choose, in bytes, before the browser shrinks it. */
export const SOURCE_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

/** The file types the user may choose; the server takes only these, too. */
export const SOURCE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** The longest edge, in pixels, the browser shrinks a chosen image to before it is uploaded. */
export const UPLOAD_LONG_EDGE = 2048;

/** Why the server refuses an uploaded image. */
export const ReferenceImageRule = {
  /** Not a JPEG, PNG or WebP it can decode. */
  NotImage: "not_image",
  /** More pixels than the server decodes. */
  TooLarge: "too_large",
  /** The exercise already holds `MAX_REFERENCE_IMAGES`. */
  TooMany: "too_many",
} as const;
export type ReferenceImageRule = (typeof ReferenceImageRule)[keyof typeof ReferenceImageRule];
