import { type To, useLocation } from "react-router";

// The recording sheet opens over whichever Biometrics page is showing, so its address is a search
// parameter on that page's URL rather than a route of its own: closing it leaves the user where
// they were, and a link or bookmark with the parameter opens it again.

/** `?record=` opens the sheet empty; `?record=<measure>` opens it with that measure. */
const RECORD_PARAM = "record";
/** `?checkIn=<check-in>` opens the sheet to perform that check-in. */
const CHECK_IN_PARAM = "checkIn";

/** What the sheet was opened for. */
export type SheetRequest =
  | { mode: "empty" }
  | { mode: "measure"; measure: string }
  | { mode: "checkIn"; checkIn: string };

/** The sheet the URL asks for, or `null` when it asks for none. */
export function sheetRequestOf(params: URLSearchParams): SheetRequest | null {
  const value = params.get(RECORD_PARAM);
  if (value !== null) return value === "" ? { mode: "empty" } : { mode: "measure", measure: value };
  const checkIn = params.get(CHECK_IN_PARAM);
  return checkIn ? { mode: "checkIn", checkIn } : null;
}

/** The page's search string with the sheet open for `request`. */
export function withSheet(search: string, request: SheetRequest): string {
  const params = new URLSearchParams(withoutSheet(search));
  if (request.mode === "checkIn") params.set(CHECK_IN_PARAM, request.checkIn);
  else params.set(RECORD_PARAM, request.mode === "measure" ? request.measure : "");
  return `?${params.toString()}`;
}

/** The page's search string with the sheet closed. */
export function withoutSheet(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(RECORD_PARAM);
  params.delete(CHECK_IN_PARAM);
  const rest = params.toString();
  return rest === "" ? "" : `?${rest}`;
}

/** Links that open the sheet over the current page, one per request. */
export function useSheetLinks(): (request: SheetRequest) => To {
  const { pathname, search } = useLocation();
  return (request) => ({ pathname, search: withSheet(search, request) });
}

/** A link that opens the sheet for `request` over the current page. */
export function useSheetLink(request: SheetRequest): To {
  return useSheetLinks()(request);
}
