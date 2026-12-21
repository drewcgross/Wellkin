// Every story renders with the real theme tokens, fails on axe violations and has MSW ready
// for API mocking (`context.msw.use(...)` in a story's beforeEach). Mocked API responses wait
// STORY_RESPONSE_DELAY_MS; a story sets `parameters: { responseDelay: ms }` to change it, 0 to
// opt out when its point is an instant answer.
import "./preview.css";
import addonA11y from "@storybook/addon-a11y";
import { definePreview } from "@storybook/react-vite";
import { toast } from "@wellkin/core/web";
import addonMsw from "msw-storybook-addon";
import { delayResponses, STORY_RESPONSE_DELAY_MS } from "./response-delay.ts";

export default definePreview({
  addons: [addonA11y(), addonMsw()],
  parameters: {
    // "error" makes a violation fail the story's test, in Vitest and in CI.
    a11y: { test: "error" },
    responseDelay: STORY_RESPONSE_DELAY_MS,
  },
  // Runs after the MSW addon's beforeEach, which supplies `msw`, and before the story's.
  beforeEach: ({ msw, parameters }) => {
    delayResponses(msw, parameters.responseDelay);
    // Toasts outlive the Toaster that showed them, and the next story's Toaster shows any still
    // open, in its own wording; stories share a page with the files before them in the worker.
    return () => toast.dismissAll();
  },
});
