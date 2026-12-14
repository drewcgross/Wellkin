// Stand-in module copy for stories of core primitives, which core's own catalogue cannot supply
// (a weight label, a delete prompt, a success toast). Wrap a story in `withDemoText` and build descriptors with
// `demo(...)`, as a module does with its own catalogue.
import type { Decorator } from "@storybook/react-vite";
import { type DescriptorOf, coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";

const demoCatalogue = {
  "demo.weight": "Weight",
  "demo.weightHint": "Your weight this morning.",
  "demo.weightRange": "Enter a weight between {min} and {max}.",
  "demo.deleteReading.title": "Delete this reading?",
  "demo.deleteReading.body": "The reading from {day} is removed for good. This can't be undone.",
  "demo.deleteReading.confirm": "Delete reading",
  "demo.readingSaved": "Reading saved",
} as const;

/** Checks a demo descriptor's key and values against the demo catalogue. */
export const demo = (descriptor: DescriptorOf<typeof demoCatalogue>) => descriptor;

const render = createTextRenderer({ bundled: { ...coreCatalogue, ...demoCatalogue } });

export const withDemoText: Decorator = (Story) => (
  <TextProvider render={render}>
    <Story />
  </TextProvider>
);
