import { createTextRenderer } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { biometricsMessages } from "../../messages.ts";
import { type CheckIn, checkInDescription } from "./check-ins-query.ts";

const text = createTextRenderer({ bundled: biometricsMessages });

const checkIn = (described: Pick<CheckIn, "description" | "descriptionKey">): CheckIn => ({
  id: "0198f1c4-0000-7000-8000-000000000001",
  name: null,
  nameKey: "modules.biometrics.checkIn.weekly",
  members: ["weight"],
  version: 1,
  ...described,
});

describe("checkInDescription", () => {
  test("a provided check-in the user has not described reads its default", () => {
    expect(
      checkInDescription(
        checkIn({
          description: null,
          descriptionKey: "modules.biometrics.checkIn.weekly.description",
        }),
        text,
      ),
    ).toBe("Longer-term tracking");
  });

  test("the user's own description wins", () => {
    expect(
      checkInDescription(checkIn({ description: "Sundays", descriptionKey: null }), text),
    ).toBe("Sundays");
  });

  test("with neither, it has none, so its measurements show instead", () => {
    expect(checkInDescription(checkIn({ description: null, descriptionKey: null }), text)).toBe(
      null,
    );
  });
});
