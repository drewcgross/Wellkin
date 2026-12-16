import { describe, expect, test } from "vitest";
import { ageOn, dateOfBirthViolation } from "./date-of-birth.ts";

describe("ageOn", () => {
  test.each([
    ["the day before a birthday", "1986-08-17", "2026-08-16", 39],
    ["on a birthday", "1986-08-17", "2026-08-17", 40],
    ["a birthday earlier in the year", "1986-02-03", "2026-12-16", 40],
    ["born today", "2026-12-16", "2026-12-16", 0],
    ["29 February, on 28 February of a year without one", "2000-02-29", "2027-02-28", 26],
    ["29 February, on 1 March of a year without one", "2000-02-29", "2027-03-01", 27],
    ["29 February, on 29 February", "2000-02-29", "2028-02-29", 28],
  ])("%s", (_, dateOfBirth, today, age) => {
    expect(ageOn(dateOfBirth, today)).toBe(age);
  });
});

describe("dateOfBirthViolation", () => {
  test.each([
    ["today", "2026-12-16", null],
    ["tomorrow", "2026-12-17", "in_future"],
    ["exactly 130 years ago", "1896-12-16", null],
    ["130 years and a day ago", "1896-12-15", "too_long_ago"],
  ])("%s", (_, dateOfBirth, rule) => {
    expect(dateOfBirthViolation(dateOfBirth, "2026-12-16")).toBe(rule);
  });
});
