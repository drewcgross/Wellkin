import { describe, expect, test } from "vitest";
import { fullName, initials, shortName } from "./names.ts";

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

describe("initials", () => {
  test("are the first letters of the first and last name", () => {
    expect(initials({ ...none, firstName: "Ada", lastName: "Lovelace" })).toBe("AL");
  });

  test("never use the preferred name", () => {
    expect(initials({ firstName: "Margaret", lastName: "Hamilton", preferredName: "Peggy" })).toBe(
      "MH",
    );
    expect(initials({ ...none, preferredName: "Peggy" })).toBeNull();
  });

  test("are one letter with only a first or only a last name", () => {
    expect(initials({ ...none, firstName: "Ada" })).toBe("A");
    expect(initials({ ...none, lastName: "Lovelace" })).toBe("L");
  });

  test("are none with no name, so the avatar is neutral", () => {
    expect(initials(none)).toBeNull();
  });

  test("are capitals, whatever case the name was given in", () => {
    expect(initials({ ...none, firstName: "bell", lastName: "hooks" })).toBe("BH");
  });

  test("keep a letter whole when it is written with a combining mark", () => {
    // "E" + U+0301 COMBINING ACUTE ACCENT: one letter in two code points.
    expect(initials({ ...none, firstName: "E\u0301mile", lastName: "Zola" })).toBe("E\u0301Z");
  });
});
