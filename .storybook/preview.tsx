// Every story renders with the real theme tokens, fails on axe violations and has MSW ready
// for API mocking (`context.msw.use(...)` in a story's beforeEach).
import "./preview.css";
import addonA11y from "@storybook/addon-a11y";
import { definePreview } from "@storybook/react-vite";
import addonMsw from "msw-storybook-addon";

export default definePreview({
  addons: [addonA11y(), addonMsw()],
  parameters: {
    // "error" makes a violation fail the story's test, in Vitest and in CI.
    a11y: { test: "error" },
  },
});
