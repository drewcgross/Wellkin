import { describe, expect, test } from "vitest";
import { sheetRequestOf, withoutSheet, withSheet } from "./sheet-request.ts";

describe("the recording sheet's address", () => {
  test("a bare `record` opens it empty, and `record=<measurement>` with that measurement", () => {
    expect(sheetRequestOf(new URLSearchParams("record"))).toEqual({ mode: "empty" });
    expect(sheetRequestOf(new URLSearchParams("?record="))).toEqual({ mode: "empty" });
    expect(sheetRequestOf(new URLSearchParams("record=body-fat"))).toEqual({
      mode: "measurement",
      measurement: "body-fat",
    });
  });

  test("without `record` the page shows no sheet", () => {
    expect(sheetRequestOf(new URLSearchParams(""))).toBeNull();
    expect(sheetRequestOf(new URLSearchParams("range=1Y"))).toBeNull();
  });

  test("opening it keeps the page's own parameters, and closing it gives them back", () => {
    expect(withSheet("", { mode: "empty" })).toBe("?record=");
    expect(withSheet("?range=1Y", { mode: "measurement", measurement: "waist" })).toBe(
      "?range=1Y&record=waist",
    );
    expect(withSheet("?record=waist", { mode: "empty" })).toBe("?record=");
    expect(withoutSheet("?range=1Y&record=waist")).toBe("?range=1Y");
    expect(withoutSheet("?record=")).toBe("");
  });

  test("`checkIn=<id>` opens it to perform that check-in", () => {
    expect(sheetRequestOf(new URLSearchParams("checkIn=daily"))).toEqual({
      mode: "checkIn",
      checkIn: "daily",
    });
    expect(withSheet("?range=1Y", { mode: "checkIn", checkIn: "daily" })).toBe(
      "?range=1Y&checkIn=daily",
    );
    expect(withSheet("?checkIn=daily", { mode: "empty" })).toBe("?record=");
    expect(withSheet("?record=waist", { mode: "checkIn", checkIn: "daily" })).toBe(
      "?checkIn=daily",
    );
    expect(withoutSheet("?range=1Y&checkIn=daily")).toBe("?range=1Y");
  });
});
