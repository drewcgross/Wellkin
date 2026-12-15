import {
  isArgumentElement,
  isDateElement,
  isNumberElement,
  isPluralElement,
  isSelectElement,
  isTagElement,
  isTimeElement,
  type MessageFormatElement,
  parse,
} from "@formatjs/icu-messageformat-parser";
import type {
  ContentMetadata,
  DialogPart,
  EntryMetadata,
  ParameterMetadata,
} from "./content-metadata.ts";
import type { Catalogue } from "./translator.ts";

export type MetadataProblem =
  | "unknown-key"
  | "undescribed-parameter"
  | "unknown-parameter"
  | "undescribed-runtime-key"
  | "incomplete-dialog-group";

export interface KeyedMetadataProblem {
  key: string;
  problem: MetadataProblem;
  /** The parameter or dialog group the problem is about. */
  detail?: string;
}

/**
 * Every way an owner's metadata disagrees with its catalogue; empty when it conforms. Metadata
 * that is declared is always checked; only a strict owner must describe every parameter.
 */
export function metadataProblems(
  catalogue: Catalogue,
  metadata: ContentMetadata,
): KeyedMetadataProblem[] {
  const problems: KeyedMetadataProblem[] = [];
  const entries: Readonly<Record<string, EntryMetadata | undefined>> = metadata.entries;
  for (const [key, entry] of Object.entries(entries)) {
    if (!(key in catalogue)) problems.push({ key, problem: "unknown-key" });
    else if (entry?.runtime && isBlank(entry.runtime.description)) {
      problems.push({ key, problem: "undescribed-runtime-key" });
    }
  }
  for (const [key, message] of Object.entries(catalogue)) {
    problems.push(...parameterProblems(key, message, entries[key], metadata.strict === true));
  }
  problems.push(...dialogGroupProblems(entries));
  return problems;
}

const DIALOG_PARTS: readonly DialogPart[] = ["title", "description", "action"];

/** A dialog can only be shown whole: each group needs a title, a description and an action. */
function dialogGroupProblems(
  entries: Readonly<Record<string, EntryMetadata | undefined>>,
): KeyedMetadataProblem[] {
  const groups = new Map<string, { keys: string[]; parts: Set<DialogPart> }>();
  for (const [key, entry] of Object.entries(entries)) {
    if (!entry?.dialog) continue;
    const group = groups.get(entry.dialog.group) ?? { keys: [], parts: new Set() };
    group.keys.push(key);
    group.parts.add(entry.dialog.part);
    groups.set(entry.dialog.group, group);
  }
  return [...groups].flatMap(([id, { keys, parts }]) =>
    DIALOG_PARTS.every((part) => parts.has(part))
      ? []
      : keys.map((key) => ({ key, problem: "incomplete-dialog-group" as const, detail: id })),
  );
}

function parameterProblems(
  key: string,
  message: string,
  entry: EntryMetadata | undefined,
  strict: boolean,
): KeyedMetadataProblem[] {
  const used = parametersOf(message);
  const declared: Readonly<Record<string, ParameterMetadata | undefined>> = entry?.parameters ?? {};
  const problems: KeyedMetadataProblem[] = [];
  for (const parameter of used) {
    const described = declared[parameter];
    if (described === undefined ? strict : !isDescribed(described)) {
      problems.push({ key, problem: "undescribed-parameter", detail: parameter });
    }
  }
  for (const parameter of Object.keys(declared)) {
    if (!used.has(parameter))
      problems.push({ key, problem: "unknown-parameter", detail: parameter });
  }
  return problems;
}

const isBlank = (text: string | undefined) => (text?.trim() ?? "") === "";

const isDescribed = ({ description, sample }: ParameterMetadata) =>
  !isBlank(description) && sample !== undefined && sample !== "";

/** The names of the ICU arguments `message` uses, in order; none if it isn't valid ICU. */
export function parametersOf(message: string): Set<string> {
  const names = new Set<string>();
  try {
    collect(parse(message), names);
  } catch {
    // Invalid ICU is reported as such by the catalogue checks.
  }
  return names;
}

function collect(elements: readonly MessageFormatElement[], names: Set<string>): void {
  for (const element of elements) {
    if (
      isArgumentElement(element) ||
      isNumberElement(element) ||
      isDateElement(element) ||
      isTimeElement(element)
    ) {
      names.add(element.value);
    } else if (isPluralElement(element) || isSelectElement(element)) {
      names.add(element.value);
      for (const option of Object.values(element.options)) collect(option.value, names);
    } else if (isTagElement(element)) {
      collect(element.children, names);
    }
  }
}
