import { describe, expect, test } from "vitest";
import { fullName, shortName } from "./names.ts";

const none = { firstName: null, lastName: null, preferredName: null };

describe("shortName", () => {
  test("is the preferred name when there is one", () => {
    expect(shortName({ firstName: "Margaret", lastName: "Hamilton", preferredName: "Peggy" })).toBe(
      "Peggy",
    );
  });

  test("is the first name when there is no preferred name", () => {
    expect(shortName({ ...none, firstName: "Ada", lastName: "Lovelace" })).toBe("Ada");
  });

  test("is no name with neither a preferred nor a first name", () => {
    expect(shortName({ ...none, lastName: "Lovelace" })).toBeNull();
    expect(shortName(none)).toBeNull();
  });
});

describe("fullName", () => {
  test("is the first and last name, never the preferred name", () => {
    expect(fullName({ firstName: "Margaret", lastName: "Hamilton", preferredName: "Peggy" })).toBe(
      "Margaret Hamilton",
    );
  });

  test("is whichever of first and last name there is", () => {
    expect(fullName({ ...none, firstName: "Ada" })).toBe("Ada");
    expect(fullName({ ...none, lastName: "Lovelace", preferredName: "Ada" })).toBe("Lovelace");
  });

  test("is the short name with neither a first nor a last name", () => {
    expect(fullName({ ...none, preferredName: "Peggy" })).toBe("Peggy");
    expect(fullName(none)).toBeNull();
  });
});
