import { type To, useLocation } from "react-router";

// The recording sheet opens over whichever Biometrics page is showing, so its address is a search
// parameter on that page's URL rather than a route of its own: closing it leaves the user where
// they were, and a link or bookmark with the parameter opens it again.

/** `?record=` opens the sheet empty; `?record=<measure>` opens it with that measure. */
const RECORD_PARAM = "record";

/** What the sheet was opened for. */
export type SheetRequest = { mode: "empty" } | { mode: "measure"; measure: string };

/** The sheet the URL asks for, or `null` when it asks for none. */
export function sheetRequestOf(params: URLSearchParams): SheetRequest | null {
  const value = params.get(RECORD_PARAM);
  if (value === null) return null;
  return value === "" ? { mode: "empty" } : { mode: "measure", measure: value };
}

/** The page's search string with the sheet open for `request`. */
export function withSheet(search: string, request: SheetRequest): string {
  const params = new URLSearchParams(search);
  params.set(RECORD_PARAM, request.mode === "measure" ? request.measure : "");
  return `?${params.toString()}`;
}

/** The page's search string with the sheet closed. */
export function withoutSheet(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(RECORD_PARAM);
  const rest = params.toString();
  return rest === "" ? "" : `?${rest}`;
}

/** A link that opens the sheet for `request` over the current page. */
export function useSheetLink(request: SheetRequest): To {
  const { pathname, search } = useLocation();
  return { pathname, search: withSheet(search, request) };
}
