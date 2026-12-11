// Public entrypoint of @wellkin/dev-tools/marker: the string that marks the toolbar in the DOM.
// `pnpm bundle:check` fails if it ever appears in a production build of the SPA.
export const DEV_TOOLS_MARKER = "data-wellkin-dev-tools";
