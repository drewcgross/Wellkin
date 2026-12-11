import type { Catalogue, MessageKey, MessageValues } from "./translator.ts";

/**
 * A piece of UI text named by catalogue key and params, never a raw string. Toast, field-error and
 * confirm APIs take descriptors so that every word a user sees stays in a catalogue (spec #21).
 */
export type TextDescriptor<C extends Catalogue> = {
  [K in MessageKey<C>]: keyof MessageValues<C, K> extends never
    ? { key: K; values?: undefined }
    : { key: K; values: MessageValues<C, K> };
}[MessageKey<C>];
