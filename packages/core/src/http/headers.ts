// Request and response headers of the capability API (issue #21, "HTTP mapping"). Shared by
// the server transport and the web client, so it imports nothing server-side.

/** Dev only (`WELLKIN_AUTH=dev`): the acting user's id, trusted by the dev principal resolver. */
export const DEV_USER_HEADER = "x-wellkin-dev-user";

export const TracingHeader = {
  Correlation: "x-correlation-id",
  Invocation: "x-invocation-id",
} as const;
