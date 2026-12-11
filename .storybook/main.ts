// Storybook is the component test seam (spec #21 "Testing Decisions", layer 2). Stories sit next
// to their components; the Vitest `storybook` project runs every one of them in Chromium.
import tailwindcss from "@tailwindcss/vite";
import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  framework: "@storybook/react-vite",
  stories: ["../{apps,packages,modules}/*/src/**/*.stories.tsx", "./*.stories.tsx"],
  addons: ["@storybook/addon-vitest", "@storybook/addon-a11y", "msw-storybook-addon"],
  // Serves MSW's generated mockServiceWorker.js (`msw init .storybook/public`).
  staticDirs: ["./public"],
  // Docgen (Controls, args table) needs the TypeScript compiler API, which TypeScript 7.0 lacks;
  // the repo compiles with 7.0 and gives docgen TypeScript 6 (spec #21). Drop once on TS 7.1.
  typescript: { docgenSpecifier: "@typescript/typescript6" },
  core: { disableTelemetry: true },
  viteFinal: (config) => ({ ...config, plugins: [...(config.plugins ?? []), tailwindcss()] }),
});
