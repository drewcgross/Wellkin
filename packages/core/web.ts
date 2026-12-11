// Public entrypoint of @wellkin/core/web: shared UI primitives for the SPA and module /web
// packages. Everything under src/ is internal.
export { Button } from "./src/web/button/button.tsx";
export type { ButtonProps } from "./src/web/button/button.tsx";
export { errorToastText } from "./src/web/toast/error-toast-text.ts";
export { Toaster, toast } from "./src/web/toast/toast.tsx";
export type { ErrorToastOptions, ToasterProps } from "./src/web/toast/toast.tsx";
