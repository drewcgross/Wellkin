import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { TrainingMessages } from "../../messages.ts";

/** A Training message and its values; a key outside the module's catalogue fails to compile. */
export type TrainingText = DescriptorOf<TrainingMessages>;

/** Renders Training's own messages, checked against its catalogue. */
export function useTrainingText(): (descriptor: TrainingText) => string {
  const text = useText();
  return (descriptor) => text(descriptor);
}
