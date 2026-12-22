import { UPLOAD_BODY_LIMIT } from "@wellkin/core";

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

/** Room in an upload's body for all but the image: the JSON around it, its id and exercise. */
const UPLOAD_ENVELOPE_BYTES = 1024;

/**
 * The largest image file, in bytes, one upload carries: sent as base64, 4 characters for every 3
 * bytes, it and the rest of the request fit the upload body limit.
 */
export const UPLOAD_IMAGE_MAX_BYTES =
  Math.floor((UPLOAD_BODY_LIMIT - UPLOAD_ENVELOPE_BYTES) / 4) * 3;

/** The most base64 characters an uploaded image is sent as. */
export const UPLOAD_IMAGE_MAX_BASE64 = (UPLOAD_IMAGE_MAX_BYTES / 3) * 4;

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
