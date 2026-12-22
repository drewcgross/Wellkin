import { expect, test } from "vitest";
import { shrunkSize, sourceFileProblem } from "./prepare-reference-image.ts";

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
