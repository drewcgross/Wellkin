import sharp from "sharp";
import { ReferenceImageRule } from "../reference-images.ts";

// The server is the trust boundary for reference images (#240): whatever a caller sends, only a
// JPEG, PNG or WebP is decoded, within a pixel limit, and what is stored is re-encoded from its
// pixels alone, so no metadata (camera, place, comments) survives.

// sharp's decoders are process-wide, and nothing else on the server decodes images: every one
// but these three is turned off, SVG, TIFF, GIF, HEIF and the rest.
sharp.block({ operation: ["VipsForeignLoad"] });
sharp.unblock({
  operation: ["VipsForeignLoadJpegBuffer", "VipsForeignLoadPngBuffer", "VipsForeignLoadWebpBuffer"],
});

/** The most pixels decoded: 40 megapixels, a large photo; the browser sends at most 2048×2048. */
const MAX_INPUT_PIXELS = 40_000_000;
const IMAGE_LONG_EDGE = 1600;
const THUMBNAIL_LONG_EDGE = 320;
const QUALITY = 82;

export interface ReferenceImageFile {
  /** WebP, at most 1600 px on its long edge. */
  image: Buffer;
  width: number;
  height: number;
  /** WebP, at most 320 px on its long edge. */
  thumbnail: Buffer;
}

export class ReferenceImageRefused extends Error {
  override readonly name = "ReferenceImageRefused";
  readonly rule: ReferenceImageRule;
  constructor(rule: ReferenceImageRule) {
    super(`The image was refused: ${rule}`);
    this.rule = rule;
  }
}

const within = (edge: number) => ({
  width: edge,
  height: edge,
  fit: "inside" as const,
  withoutEnlargement: true,
});

/**
 * `bytes` as a reference image: upright as its orientation says, shrunk (never enlarged) and
 * re-encoded as WebP with no metadata, with its thumbnail. Throws ReferenceImageRefused when it
 * isn't a JPEG, PNG or WebP that decodes whole, or has too many pixels.
 */
export async function referenceImageOf(bytes: Buffer): Promise<ReferenceImageFile> {
  const source = sharp(bytes, {
    autoOrient: true,
    limitInputPixels: MAX_INPUT_PIXELS,
    failOn: "error",
  });
  try {
    const [full, thumbnail] = await Promise.all([
      source.clone().resize(within(IMAGE_LONG_EDGE)).webp({ quality: QUALITY }).toBuffer({
        resolveWithObject: true,
      }),
      source.clone().resize(within(THUMBNAIL_LONG_EDGE)).webp({ quality: QUALITY }).toBuffer(),
    ]);
    return { image: full.data, width: full.info.width, height: full.info.height, thumbnail };
  } catch (error) {
    const tooLarge = error instanceof Error && /pixel limit/i.test(error.message);
    throw new ReferenceImageRefused(
      tooLarge ? ReferenceImageRule.TooLarge : ReferenceImageRule.NotImage,
    );
  }
}
