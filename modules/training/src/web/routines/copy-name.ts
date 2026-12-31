import { LOCALE } from "@wellkin/core";
import { ROUTINE_NAME_MAX } from "../../routine/routine-document.ts";
import { isTooLong } from "./editor/draft-readiness.ts";

/**
 * What a copy of the routine called `name` is called: `named` says it is one. Where that is too
 * long, or is the original's own name because that was itself cut, less of the name is kept: up to
 * a word's end if it has one, never part of a character.
 */
export function copyNameOf(name: string, named: (name: string) => string): string {
  const fits = (kept: string) => {
    const made = named(kept);
    return made !== name && !isTooLong(made, ROUTINE_NAME_MAX);
  };
  if (fits(name)) return named(name);
  const characters = Array.from(new Intl.Segmenter(LOCALE).segment(name), ({ segment }) => segment);
  const upTo = (end: number) => characters.slice(0, end).join("");
  const wordEnds = characters.flatMap((character, index) =>
    /^\s+$/.test(character) ? [upTo(index).replace(/[\s,;:\p{Pd}]+$/u, "")] : [],
  );
  const kept =
    wordEnds.findLast((words) => words !== "" && fits(words)) ??
    characters.map((_, index) => upTo(index).trimEnd()).findLast(fits) ??
    "";
  return named(kept);
}
