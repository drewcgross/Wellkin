import type { GetICUArgs } from "@schummar/icu-type-parser";
import { IntlMessageFormat } from "intl-messageformat";
import { LOCALE } from "./locale.ts";

/** A flat map from owner-prefixed key (`core.actions.dismiss`) to an ICU message. */
export type Catalogue = Readonly<Record<string, string>>;

export type MessageKey<C extends Catalogue> = keyof C & string;

// Plural and selectordinal arguments take a number for category selection only; messages never
// format quantities, dates or units, so callers pass already-formatted strings (spec "UI text").
export type MessageValues<C extends Catalogue, K extends MessageKey<C>> = GetICUArgs<
  C[K],
  { ICUArgument: string; ICUNumberArgument: number; ICUDateArgument: never }
>;

type ValuesArg<C extends Catalogue, K extends MessageKey<C>> = keyof MessageValues<
  C,
  K
> extends never
  ? [values?: undefined]
  : [values: MessageValues<C, K>];

export type Translate<C extends Catalogue> = <K extends MessageKey<C>>(
  key: K,
  ...values: ValuesArg<C, K>
) => string;

/** A replacement for some bundled messages, such as a translation or a deployment's own copy. */
export interface TextSource {
  id: string;
  messages: Readonly<Partial<Record<string, string>>>;
}

/** Why a key was rendered from the bundled catalogue although overrides are registered. */
export type TextFallback =
  | { key: string; reason: "missing" }
  | { key: string; reason: "invalid"; sourceId: string };

export type TranslatorOptions<C extends Catalogue> = { bundled: C } & (
  | { overrides?: undefined; warn?: undefined }
  | { overrides: readonly TextSource[]; warn: (fallback: TextFallback) => void }
);

/**
 * Resolves each key through the sources `[...overrides, bundled]` in order. An override that lacks
 * the key or cannot render it falls back, per key, to the bundled English message with a warning.
 * A key missing from the bundled catalogue is a programming error and throws.
 */
export function createTranslator<C extends Catalogue>(options: TranslatorOptions<C>): Translate<C> {
  const resolve = createResolver(options);
  return (key, ...[values]) => resolve(key, values);
}

/**
 * User-visible copy as data: a catalogue key plus its ICU values, never a raw string (spec #21
 * "Descriptor APIs"). Type descriptors with `DescriptorOf<typeof catalogue>` where they are
 * created; shared UI accepts any owner's.
 */
export interface TextDescriptor {
  key: string;
  values?: Readonly<Record<string, unknown>> | undefined;
}

/** A descriptor whose key and values are checked against one catalogue. */
export type DescriptorOf<C extends Catalogue> = {
  [K in MessageKey<C>]: keyof MessageValues<C, K> extends never
    ? { key: K; values?: undefined }
    : { key: K; values: MessageValues<C, K> };
}[MessageKey<C>];

export type RenderText = (descriptor: TextDescriptor) => string;

/** Renders descriptors exactly as `createTranslator` renders keys, with the same fallbacks. */
export function createTextRenderer<C extends Catalogue>(options: TranslatorOptions<C>): RenderText {
  const resolve = createResolver(options);
  return ({ key, values }) => resolve(key, values);
}

function createResolver<C extends Catalogue>({
  bundled,
  overrides = [],
  warn,
}: TranslatorOptions<C>): (
  key: string,
  values: Readonly<Record<string, unknown>> | undefined,
) => string {
  return (key, values) => {
    let supplied = false;
    for (const source of overrides) {
      const message = source.messages[key];
      if (message === undefined) continue;
      supplied = true;
      try {
        return format(message, values);
      } catch {
        warn?.({ key, reason: "invalid", sourceId: source.id });
      }
    }
    if (overrides.length > 0 && !supplied) warn?.({ key, reason: "missing" });
    const message = bundled[key];
    if (message === undefined) throw new Error(`Unknown UI text key: ${key}`);
    return format(message, values);
  };
}

function format(message: string, values: Readonly<Record<string, unknown>> | undefined): string {
  return String(new IntlMessageFormat(message, LOCALE).format(values));
}
