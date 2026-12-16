import { describe, expect, test } from "vitest";
import { z } from "zod";
import { fieldErrorsFromFailure, fieldErrorsFromIssues } from "./field-errors.ts";

const quickLog = z.object({
  value: z.number().min(20).max(400),
  note: z.string().max(5),
});

function issuesFor(input: unknown) {
  const parsed = quickLog.safeParse(input);
  if (parsed.success) throw new Error("expected the input to fail validation");
  return parsed.error.issues;
}

describe("fieldErrorsFromIssues", () => {
  test("maps each Zod issue to its field with the core message for its code", () => {
    expect(fieldErrorsFromIssues(issuesFor({ value: 5, note: "too long" }))).toEqual({
      value: { key: "core.fieldErrors.tooSmall" },
      note: { key: "core.fieldErrors.tooBig" },
    });
  });

  test("a message given for the field and code replaces the core default", () => {
    const messages = { value: { too_small: { key: "core.actions.cancel" } } } as const;
    expect(fieldErrorsFromIssues(issuesFor({ value: 5, note: "too long" }), messages)).toEqual({
      value: { key: "core.actions.cancel" },
      note: { key: "core.fieldErrors.tooBig" },
    });
  });

  test("an issue of an unmapped code falls back to the generic message", () => {
    expect(fieldErrorsFromIssues(issuesFor({ value: "82", note: "" }))).toEqual({
      value: { key: "core.fieldErrors.invalid" },
    });
  });

  test("nested paths join with dots and the first issue on a field wins", () => {
    const issues = [
      { code: "too_big", path: ["target", "value"] },
      { code: "too_small", path: ["target", "value"] },
    ];
    expect(fieldErrorsFromIssues(issues)).toEqual({
      "target.value": { key: "core.fieldErrors.tooBig" },
    });
  });
});

describe("fieldErrorsFromFailure", () => {
  test("maps rule_violation details to the field they concern, per rule", () => {
    const failure = {
      code: "rule_violation",
      message: "Value outside the measurement's limits",
      details: { violations: [{ field: "value", rule: "outside_limits" }] },
    };
    const messages = { value: { outside_limits: { key: "core.actions.cancel" } } } as const;
    expect(fieldErrorsFromFailure(failure, messages)).toEqual({
      value: { key: "core.actions.cancel" },
    });
  });

  test("a rule with no message of its own gets the generic rule message", () => {
    const failure = {
      code: "rule_violation",
      message: "Deadline in the past",
      details: { violations: [{ field: "deadline", rule: "in_past" }] },
    };
    expect(fieldErrorsFromFailure(failure)).toEqual({
      deadline: { key: "core.fieldErrors.ruleViolation" },
    });
  });

  test("maps the Zod issues in invalid_input details per code and field", () => {
    const failure = {
      code: "invalid_input",
      message: "Input failed validation",
      details: { issues: [{ code: "too_big", path: ["note"], message: "Too big" }] },
    };
    expect(fieldErrorsFromFailure(failure)).toEqual({ note: { key: "core.fieldErrors.tooBig" } });
  });

  test("failures that are not about fields, or carry unreadable details, map to no field errors", () => {
    expect(fieldErrorsFromFailure({ code: "conflict", message: "Stale version" })).toEqual({});
    expect(
      fieldErrorsFromFailure({ code: "rule_violation", message: "?", details: "garbled" }),
    ).toEqual({});
  });
});
