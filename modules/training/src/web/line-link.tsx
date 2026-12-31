import { TextLink, type TextLinkProps } from "@wellkin/core/web";

/**
 * A `TextLink` with text close above or below it: it is as tall as its line, and so is its focus
 * ring, which then never crosses that text. Its target still reaches 44px, over the text around it.
 */
export const LineLink = (props: Omit<TextLinkProps, "className" | "chevron">) => (
  <TextLink
    {...props}
    className="relative min-h-6 rounded-sm break-words after:absolute after:inset-x-0 after:-inset-y-2.5"
  />
);
