import { expect, test } from "vitest";
import { boardsInSource, uncoveredBoards } from "./board-coverage.ts";

test("reads a single board and a list of boards", () => {
  const source = [
    'export const Main = meta.story({ parameters: { board: "01-main" } });',
    'export const Phone = meta.story({ parameters: { board: ["11-main-390", "12-main-320"] } });',
  ].join("\n");
  expect(boardsInSource(source)).toEqual(["01-main", "11-main-390", "12-main-320"]);
});

test("ignores stories that claim no board", () => {
  expect(
    boardsInSource('export const Open = meta.story({ parameters: { layout: "fullscreen" } });'),
  ).toEqual([]);
});

test("lists the boards no story claims, in board order", () => {
  const sources = ['parameters: { board: "02-empty" }', 'parameters: { board: ["04-saved"] }'];
  expect(uncoveredBoards(["01-main", "02-empty", "03-invalid", "04-saved"], sources)).toEqual([
    "01-main",
    "03-invalid",
  ]);
});
