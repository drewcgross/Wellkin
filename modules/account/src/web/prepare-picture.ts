import type { DraftPicture } from "./avatar-draft.ts";

/** The side of the square every avatar picture is stored at, in pixels. */
const SIDE = 256;
const WEBP = "image/webp";
const QUALITY = 0.85;

/** Why the browser couldn't turn a file into an avatar picture. */
export const PrepareFailure = {
  /** The browser can't decode the file as an image. */
  Unreadable: "unreadable",
  /** The browser can't encode WebP, so the server would refuse what it made. */
  NoWebp: "no_webp",
} as const;
export type PrepareFailure = (typeof PrepareFailure)[keyof typeof PrepareFailure];

export class PrepareError extends Error {
  override readonly name = "PrepareError";
  constructor(readonly failure: PrepareFailure) {
    super(`The picture couldn't be prepared: ${failure}`);
  }
}

/** Decodes any image the browser can show, SVG included, through an image element. */
async function decoded(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.naturalWidth === 0 || image.naturalHeight === 0) throw new Error("No pixels");
    return image;
  } catch {
    throw new PrepareError(PrepareFailure.Unreadable);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function dataUrlOf(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The picture was read as bytes, not a data URL"));
    });
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
}

/**
 * `file` as an avatar picture: its centre cropped to a square and drawn at 256×256 as WebP, ready
 * to preview and upload. Throws a PrepareError when the browser can't decode the file or can't
 * encode WebP.
 */
export async function preparePicture(file: Blob): Promise<DraftPicture> {
  const image = await decoded(file);
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext("2d");
  if (!context) throw new PrepareError(PrepareFailure.Unreadable);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (image.naturalWidth - side) / 2,
    (image.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    SIDE,
    SIDE,
  );
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, WEBP, QUALITY));
  // A browser that can't encode WebP hands back a PNG instead.
  if (blob?.type !== WEBP) throw new PrepareError(PrepareFailure.NoWebp);
  const url = await dataUrlOf(blob);
  return { url, upload: url.slice(url.indexOf(",") + 1) };
}
