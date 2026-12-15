import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { ContentMessages } from "../../messages.ts";

/** A Content Studio message and its values; a key outside the module's catalogue fails to compile. */
export type ContentText = DescriptorOf<ContentMessages>;

/** Renders the Content Studio's own messages, checked against its catalogue. */
export function useContentText(): (descriptor: ContentText) => string {
  const text = useText();
  return (descriptor) => text(descriptor);
}
