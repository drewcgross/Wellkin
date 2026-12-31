import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { TrainingMessages } from "../../messages.ts";

/** A Training message and its values; a key outside the module's catalogue fails to compile. */
export type TrainingText = DescriptorOf<TrainingMessages>;

/** Puts a Training message into words. */
export type Say = (descriptor: TrainingText) => string;

/** Renders Training's own messages, checked against its catalogue. */
export function useTrainingText(): Say {
  const text = useText();
  return (descriptor) => text(descriptor);
}
