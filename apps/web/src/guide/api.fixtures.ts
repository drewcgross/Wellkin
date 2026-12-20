// The companion's Guide stories share these: how they answer the API their pages read, so every
// story's handlers answer as the server does.
import { HttpResponse } from "msw";

/** Where every capability is called. */
export const API = "/api/capabilities";

/** Where Biometrics' capabilities are called. */
export const BIOMETRICS_API = `${API}/modules/biometrics`;

/** How the server answers a capability that succeeded with `value`. */
export const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

/** The string `key` of a request's JSON body, if it has one. */
export const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};
