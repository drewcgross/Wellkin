/** How a content entry reaches the user; the Content Studio and page editor classify it by this. */
export const Presentation = {
  PageText: "page-text",
  Notification: "notification",
  Dialog: "dialog",
  ValidationMessage: "validation-message",
  ScreenReaderText: "screen-reader-text",
} as const;

export type PresentationType = (typeof Presentation)[keyof typeof Presentation];

/** Explains one ICU parameter to an administrator editing wording that uses it. */
export interface ParameterMetadata {
  /** What the application passes, in plain words. */
  description?: string;
  /** A representative value for previews; a number for a plural or selectordinal argument. */
  sample?: string | number;
}

/** The part of a confirm dialog an entry supplies. */
export const DialogPart = {
  Title: "title",
  Description: "description",
  Action: "action",
} as const;

export type DialogPart = (typeof DialogPart)[keyof typeof DialogPart];

interface EntryMetadataBase {
  /** By parameter name; describes every parameter the default wording uses. */
  parameters?: Readonly<Record<string, ParameterMetadata>>;
  /**
   * Declared for a key the code builds at runtime (`core.chart.range.${range}`), which no
   * search of the source finds; the description says where it shows.
   */
  runtime?: { description?: string };
}

/**
 * Metadata next to one entry's default wording. A dialog entry names its dialog group, which
 * links the title, description and action keys one dialog shows together.
 */
export type EntryMetadata = EntryMetadataBase &
  (
    | { presentation?: Exclude<PresentationType, "dialog">; dialog?: never }
    | { presentation: "dialog"; dialog: { group: string; part: DialogPart } }
  );

/**
 * One content owner's metadata for its catalogue's entries. Every owner must describe every
 * parameter of every entry, and every key it builds at runtime.
 */
export interface ContentMetadata<K extends string = string> {
  entries: { readonly [Key in K]?: EntryMetadata };
}

/** The entry's declared presentation type; page text unless declared otherwise. */
export function presentationOf(
  metadata: ContentMetadata | undefined,
  key: string,
): PresentationType {
  const entries: Readonly<Record<string, EntryMetadata | undefined>> = metadata?.entries ?? {};
  return entries[key]?.presentation ?? Presentation.PageText;
}
