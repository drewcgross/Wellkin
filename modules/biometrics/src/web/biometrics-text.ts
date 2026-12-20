import type { Capabilities } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";

/** A Biometrics message and its values; a key outside the module's catalogue fails to compile. */
export type BiometricsText = DescriptorOf<BiometricsMessages>;

/** The user's preferences Biometrics' pages show values and times by. */
export type Prefs = Pick<
  Capabilities["core.prefs.get"]["output"],
  "unitSystem" | "timeZone" | "dateFormat" | "timeFormat"
>;

/** Renders Biometrics' own messages, checked against its catalogue. */
export function useBiometricsText(): (descriptor: BiometricsText) => string {
  const text = useText();
  return (descriptor) => text(descriptor);
}

/**
 * A space between two pieces of text set as separate elements, which keeps them apart for
 * assistive technology and copying where the layout (flex, sr-only) would run them together.
 * jsx-no-literals rejects a bare `{" "}`.
 */
export const WORD_SPACE = " ";
