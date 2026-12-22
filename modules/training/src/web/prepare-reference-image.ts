import {
  SOURCE_IMAGE_MAX_BYTES,
  SOURCE_IMAGE_TYPES,
  UPLOAD_IMAGE_MAX_BYTES,
  UPLOAD_LONG_EDGE,
} from "../reference-images.ts";

// The browser's part in adding a reference image: refuse what the server would, before any upload,
// and send a smaller file. The server still decodes, checks and re-encodes everything.

/** What the browser can turn into an image to upload beyond JPEG, PNG and WebP: a phone's HEIC. */
const CONVERTIBLE_TYPES = ["image/heic", "image/heif"];

/** What the user may choose, for the file picker. */
export const ACCEPTED_TYPES = [...SOURCE_IMAGE_TYPES, ...CONVERTIBLE_TYPES].join(",");

/** Why the browser won't upload a file the user chose. */
export const SourceProblem = {
  WrongType: "wrong_type",
  TooBig: "too_big",
  /** The browser couldn't decode it, a HEIC on a browser that can't convert one included. */
  Unreadable: "unreadable",
} as const;
export type SourceProblem = (typeof SourceProblem)[keyof typeof SourceProblem];

export class SourceRefused extends Error {
  override readonly name = "SourceRefused";
  readonly problem: SourceProblem;
  constructor(problem: SourceProblem) {
    super(`The image wasn't uploaded: ${problem}`);
    this.problem = problem;
  }
}

/** Why `file` can't be uploaded, by its type and size alone; null when it may be. */
export function sourceFileProblem(file: Pick<Blob, "type" | "size">): SourceProblem | null {
  if (![...SOURCE_IMAGE_TYPES, ...CONVERTIBLE_TYPES].includes(file.type)) {
    return SourceProblem.WrongType;
  }
  return file.size > SOURCE_IMAGE_MAX_BYTES ? SourceProblem.TooBig : null;
}

/** `width`×`height` shrunk to fit 2048 px on its long edge, never enlarged. */
export function shrunkSize(width: number, height: number) {
  const scale = Math.min(1, UPLOAD_LONG_EDGE / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

async function decoded(file: Blob): Promise<ImageBitmap> {
  try {
    // Applies the file's orientation, so what is drawn is upright.
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new SourceRefused(SourceProblem.Unreadable);
  }
}

const encoded = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** The qualities an image is encoded at, best first, before it is drawn smaller. */
const QUALITIES = [0.9, 0.75, 0.6];
/** How much smaller, on each edge, an image is drawn when it fits at no quality. */
const SMALLER = 0.75;
/** The most times an image is drawn smaller before giving up: by then it is tiny. */
const MOST_SHRINKS = 8;

/**
 * The first file `encode` makes, at the best quality and then the largest scale, that is at most
 * `maxBytes`; null when it makes none, or none fits.
 */
export async function encodedToFit(
  encode: (scale: number, quality: number) => Promise<Blob | null>,
  maxBytes: number,
): Promise<Blob | null> {
  for (let shrinks = 0, scale = 1; shrinks <= MOST_SHRINKS; shrinks += 1, scale *= SMALLER) {
    for (const quality of QUALITIES) {
      const blob = await encode(scale, quality);
      if (!blob) return null;
      if (blob.size <= maxBytes) return blob;
    }
  }
  return null;
}

function base64Of(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      resolve(url.slice(url.indexOf(",") + 1));
    });
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
}

/**
 * `file` ready to upload, base64-encoded: checked, drawn at most 2048 px on its long edge, and
 * encoded as WebP, or JPEG where the browser can't encode WebP, at a quality and size that fit one
 * upload. Throws a SourceRefused when it is the wrong type, too big, or the browser can't decode it.
 */
export async function prepareReferenceImage(file: Blob): Promise<string> {
  const problem = sourceFileProblem(file);
  if (problem) throw new SourceRefused(problem);
  const bitmap = await decoded(file);
  const size = shrunkSize(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new SourceRefused(SourceProblem.Unreadable);
  }
  const encode = async (scale: number, quality: number) => {
    canvas.width = Math.max(1, Math.round(size.width * scale));
    canvas.height = Math.max(1, Math.round(size.height * scale));
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // A browser that can't encode WebP hands back a PNG, larger than a JPEG of a photo.
    const webp = await encoded(canvas, "image/webp", quality);
    return webp?.type === "image/webp" ? webp : encoded(canvas, "image/jpeg", quality);
  };
  let blob: Blob | null;
  try {
    blob = await encodedToFit(encode, UPLOAD_IMAGE_MAX_BYTES);
  } finally {
    bitmap.close();
  }
  if (!blob) throw new SourceRefused(SourceProblem.Unreadable);
  return base64Of(blob);
}
