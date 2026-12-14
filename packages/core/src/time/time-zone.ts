// Intl also accepts UTC offsets ("+05:00") as a timeZone; they have no DST rules, so they are
// not a place's timezone and are refused. Names start with a letter ("UTC", "Pacific/Auckland").
const NAMED = /^[A-Za-z]/;

/** True for a name the runtime's IANA database knows, including links such as "US/Eastern". */
export function isIanaTimeZone(name: string): boolean {
  if (!NAMED.test(name)) return false;
  try {
    // Throws a RangeError for a name it does not know.
    return new Intl.DateTimeFormat("en-US", { timeZone: name }).resolvedOptions().timeZone !== "";
  } catch {
    return false;
  }
}
