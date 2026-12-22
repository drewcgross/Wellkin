import {
  SOURCE_IMAGE_MAX_BYTES,
  SOURCE_IMAGE_TYPES,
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

const encoded = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));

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
 * encoded as WebP, or JPEG where the browser can't encode WebP. Throws a SourceRefused when it
 * is the wrong type, too big, or the browser can't decode it.
 */
export async function prepareReferenceImage(file: Blob): Promise<string> {
  const problem = sourceFileProblem(file);
  if (problem) throw new SourceRefused(problem);
  const bitmap = await decoded(file);
  const size = shrunkSize(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new SourceRefused(SourceProblem.Unreadable);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  // A browser that can't encode WebP hands back a PNG, larger than a JPEG of a photo.
  const webp = await encoded(canvas, "image/webp");
  const blob = webp?.type === "image/webp" ? webp : await encoded(canvas, "image/jpeg");
  if (!blob) throw new SourceRefused(SourceProblem.Unreadable);
  return base64Of(blob);
}
