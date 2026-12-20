// Section 7's Guide stories on Personal details share these: Ada's details filled in, and a save
// that answers as the server would or with a given failure, so each state shows on a real form.
import { HttpResponse, http } from "msw";
import { PERSONAL_DETAILS_GET } from "../frame/app-frame.fixtures.tsx";

export const PERSONAL_DETAILS = "/account/personal";
const UPDATE = "/api/capabilities/system/account/updatePersonalDetails";

// Ada's details filled in, so every field reads as a detail she keeps, not an empty form.
export const adaDetails = {
  firstName: "Ada",
  lastName: "Moreno",
  preferredName: null,
  pronouns: "she/her",
  dateOfBirth: "1990-04-12",
  shortName: "Ada",
  fullName: "Ada Moreno",
  version: 1,
};

/** How the server refuses a save: `code` with `details`, at `status`. */
export const refused = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Refused", details } }, { status });

/**
 * Ada's details, and a save that keeps what was sent, or answers with `answer` instead. Put these
 * before `frameHandlers()`: the first match wins.
 */
export const personalDetailsHandlers = (answer?: () => Response) => {
  let current: Record<string, unknown> = adaDetails;
  return [
    http.post(PERSONAL_DETAILS_GET, () => HttpResponse.json({ ok: true, value: current })),
    http.post(UPDATE, async ({ request }) => {
      if (answer) return answer();
      const body: unknown = await request.json();
      const sent = typeof body === "object" && body !== null ? body : {};
      const { expectedVersion, ...details } = Object.fromEntries(Object.entries(sent));
      current = { ...current, ...details, version: Number(expectedVersion) + 1 };
      return HttpResponse.json({ ok: true, value: current });
    }),
  ];
};
