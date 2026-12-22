import { describe, expect, test } from "vitest";
import { encodedToFit, shrunkSize, sourceFileProblem } from "./prepare-reference-image.ts";

const MB = 1024 * 1024;

test.each([
  ["a JPEG", "image/jpeg", 3 * MB, null],
  ["a PNG", "image/png", 1, null],
  ["a WebP of exactly 10 MB", "image/webp", 10 * MB, null],
  ["a HEIC, which the browser may convert", "image/heic", MB, null],
  ["a file just over 10 MB", "image/jpeg", 10 * MB + 1, "too_big"],
  ["a GIF", "image/gif", MB, "wrong_type"],
  ["a PDF", "application/pdf", MB, "wrong_type"],
  ["a file of no known type", "", MB, "wrong_type"],
] as const)("%s: %s", (_, type, size, problem) => {
  expect(sourceFileProblem({ type, size })).toBe(problem);
});

test.each([
  ["a large landscape shrinks to 2048 wide", 4000, 3000, { width: 2048, height: 1536 }],
  ["a large portrait shrinks to 2048 high", 3000, 4000, { width: 1536, height: 2048 }],
  ["a small image keeps its size", 800, 600, { width: 800, height: 600 }],
] as const)("%s", (_, width, height, size) => {
  expect(shrunkSize(width, height)).toEqual(size);
});

// A stand-in encoder: the file shrinks with its quality and with its area.
const encoder = (bytesAtFull: number) => {
  const tries: { scale: number; quality: number }[] = [];
  const encode = async (scale: number, quality: number) => {
    tries.push({ scale, quality });
    return new Blob([new Uint8Array(Math.round(bytesAtFull * quality * scale * scale))], {
      type: "image/jpeg",
    });
  };
  return { tries, encode };
};

describe("encoding to fit the upload", () => {
  test("a file that fits at the first quality is used as it is", async () => {
    const { tries, encode } = encoder(MB);
    const blob = await encodedToFit(encode, 3 * MB);
    expect(blob?.size).toBe(Math.round(MB * 0.9));
    expect(tries).toEqual([{ scale: 1, quality: 0.9 }]);
  });

  test("a photo too big at 0.9, as a noisy 2048 px JPEG can be, is encoded at a lower quality", async () => {
    const { tries, encode } = encoder(4 * MB);
    const blob = await encodedToFit(encode, 3 * MB);
    expect(blob?.size).toBeLessThanOrEqual(3 * MB);
    expect(tries.map(({ scale }) => scale)).toEqual(tries.map(() => 1));
    expect(tries.at(-1)?.quality).toBeLessThan(0.9);
  });

  test("one too big at every quality is drawn smaller until it fits", async () => {
    const { tries, encode } = encoder(20 * MB);
    const blob = await encodedToFit(encode, 3 * MB);
    expect(blob?.size).toBeLessThanOrEqual(3 * MB);
    expect(tries.at(-1)?.scale).toBeLessThan(1);
  });

  test("an encoder that gives nothing gives nothing", async () => {
    expect(await encodedToFit(async () => null, 3 * MB)).toBeNull();
  });
});
