// Public entrypoint of @wellkin/core/web: shared UI primitives for the SPA and module /web
// packages. Everything under src/ is internal.
export { Button } from "./src/web/button/button.tsx";
export type { ButtonProps } from "./src/web/button/button.tsx";
export { ConfirmDialog } from "./src/web/confirm-dialog/confirm-dialog.tsx";
export type { ConfirmDialogProps } from "./src/web/confirm-dialog/confirm-dialog.tsx";
export {
  fieldErrorsFromFailure,
  fieldErrorsFromIssues,
} from "./src/web/field-errors/field-errors.ts";
export type {
  FieldErrorMessages,
  FieldErrors,
  FieldIssue,
} from "./src/web/field-errors/field-errors.ts";
export { FormField } from "./src/web/form-field/form-field.tsx";
export type { FormFieldProps } from "./src/web/form-field/form-field.tsx";
export { PageLoad } from "./src/web/page-load/page-load.tsx";
export type { PageLoadProps, PageQuery } from "./src/web/page-load/page-load.tsx";
export { TextProvider, useText } from "./src/web/text/text.tsx";
export { errorToastText } from "./src/web/toast/error-toast-text.ts";
export { Toaster, toast } from "./src/web/toast/toast.tsx";
export type { ErrorToastOptions } from "./src/web/toast/toast.tsx";
export type { WebModule, WebModuleNav, WebModuleRoute } from "./src/module/web-module.ts";
export { assertWebModules, webModuleProblems } from "./src/module/web-module.ts";
