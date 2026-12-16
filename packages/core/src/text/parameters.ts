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

/** The names of the ICU arguments `message` uses, in order; none if it isn't valid ICU. */
export function parametersOf(message: string): Set<string> {
  const names = new Set<string>();
  try {
    collect(parse(message), names);
  } catch {
    // Invalid ICU has no parameters to name; the catalogue checks and the resolver report it.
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
