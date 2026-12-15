import {
  isDateElement,
  isNumberElement,
  isPluralElement,
  isSelectElement,
  isTagElement,
  isTimeElement,
  type MessageFormatElement,
  parse,
} from "@formatjs/icu-messageformat-parser";
import type { ContentMetadata } from "./content-metadata.ts";
import { type MetadataProblem, metadataProblems } from "./metadata-conformance.ts";
import type { Catalogue } from "./translator.ts";

/** A catalogue together with the owner it is declared by (`core`, `modules.<id>`, `system.<id>`). */
export interface OwnedCatalogue {
  owner: string;
  catalogue: Catalogue;
  /** The owner's metadata for its entries; checked against the catalogue when given. */
  metadata?: ContentMetadata | undefined;
}

export interface CatalogueProblem {
  owner: string;
  key: string;
  problem:
    | "invalid-owner"
    | "wrong-owner"
    | "duplicate-key"
    | "invalid-icu"
    | "formats-value"
    | MetadataProblem;
  /** What within the entry the problem is about, such as a parameter's name. */
  detail?: string;
}

const OWNER = /^(core|(modules|system)\.[a-z][a-z0-9-]*)$/;

/**
 * Checks catalogues against the UI text rules: a valid owner, every key inside its owner's
 * namespace, each key declared once across all catalogues, every message valid ICU, and no message
 * formatting a number, date or time itself (callers pass strings from the units/time libraries).
 * An owner's metadata, when given, must describe only its own keys and their parameters, describe
 * its runtime-built keys, and complete its dialog groups; a strict owner's must also describe every
 * parameter. Returns every problem found; an empty list means the catalogues conform.
 */
export function checkCatalogues(owned: readonly OwnedCatalogue[]): CatalogueProblem[] {
  const problems: CatalogueProblem[] = [];
  const seen = new Set<string>();
  for (const { owner, catalogue, metadata } of owned) {
    for (const [key, message] of Object.entries(catalogue)) {
      const problem = keyProblem(owner, key, seen) ?? messageProblem(message);
      if (problem) problems.push({ owner, key, problem });
      seen.add(key);
    }
    if (metadata) {
      for (const found of metadataProblems(catalogue, metadata)) problems.push({ owner, ...found });
    }
  }
  return problems;
}

function keyProblem(
  owner: string,
  key: string,
  seen: ReadonlySet<string>,
): CatalogueProblem["problem"] | undefined {
  if (!OWNER.test(owner)) return "invalid-owner";
  if (!key.startsWith(`${owner}.`) || key.length === owner.length + 1) return "wrong-owner";
  if (seen.has(key)) return "duplicate-key";
  return undefined;
}

function messageProblem(message: string): CatalogueProblem["problem"] | undefined {
  let elements: MessageFormatElement[];
  try {
    elements = parse(message);
  } catch {
    return "invalid-icu";
  }
  return elements.some(formatsValue) ? "formats-value" : undefined;
}

function formatsValue(element: MessageFormatElement): boolean {
  if (isNumberElement(element) || isDateElement(element) || isTimeElement(element)) return true;
  if (isPluralElement(element) || isSelectElement(element)) {
    return Object.values(element.options).some((option) => option.value.some(formatsValue));
  }
  if (isTagElement(element)) return element.children.some(formatsValue);
  return false;
}
