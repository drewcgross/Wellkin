// Public entrypoint of @wellkin/dev-tools: the dev user-switcher. Dev only: the SPA wraps itself in it,
// imported dynamically behind `import.meta.env.DEV`, so production builds never contain it.
export type { DevToolsProps } from "./src/dev-tools.tsx";
export { DevTools } from "./src/dev-tools.tsx";
export { DEV_TOOLS_MARKER } from "./marker.ts";
