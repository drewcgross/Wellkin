import { describe, expect, test } from "vitest";
import { ANY, NO_FILTER, showsRecorded } from "./catalogue-filter.ts";
import { addressOfFilter, filterOfAddress } from "./catalogue-address.ts";

const known = { anyReadings: true, categories: ["body-composition", "cardiovascular"] } as const;

describe("the measurement catalogue's address", () => {
  test("a bare address is the default: Recorded once the user has readings, otherwise All", () => {
    const none = { ...known, anyReadings: false };
    expect(showsRecorded(filterOfAddress("", "", known), known)).toBe(true);
    expect(showsRecorded(filterOfAddress("", "", none), none)).toBe(false);
  });

  test("it names the category, origin, tracking group and Recorded or All", () => {
    expect(
      filterOfAddress("?category=cardiovascular&origin=custom&group=g1&show=recorded", "", known),
    ).toEqual({
      search: "",
      category: "cardiovascular",
      origin: "custom",
      group: "g1",
      show: "recorded",
    });
  });

  test("a tracking group shows all its members by default, recorded or not", () => {
    expect(showsRecorded(filterOfAddress("?group=g1", "", known), known)).toBe(false);
  });

  test("the search comes from elsewhere: what the user wrote never enters the address", () => {
    expect(filterOfAddress("?search=waist", "hips", known).search).toBe("hips");
    expect(addressOfFilter("", { ...NO_FILTER, search: "hips" })).toBe("");
  });

  test("a value it doesn't know leaves that facet unfiltered", () => {
    expect(filterOfAddress("?category=feet&origin=mine&show=some", "", known)).toEqual(NO_FILTER);
  });

  test("writing it leaves defaults out and keeps the page's other parameters", () => {
    expect(
      addressOfFilter("?record=waist&category=body-composition", {
        ...NO_FILTER,
        origin: "standard",
      }),
    ).toBe("?record=waist&origin=standard");
    expect(addressOfFilter("", { ...NO_FILTER, show: "all" })).toBe("?show=all");
    expect(addressOfFilter("", { ...NO_FILTER, group: "g1", category: ANY })).toBe("?group=g1");
  });

  test("All chosen with no readings stays All once the user has readings", () => {
    const none = { ...known, anyReadings: false };
    const address = addressOfFilter("", { ...NO_FILTER, show: "all" });
    expect(showsRecorded(filterOfAddress(address, "", known), known)).toBe(false);
    // Opening a measurement and coming back writes the address again from what it read.
    const reread = addressOfFilter("", filterOfAddress(address, "", none));
    expect(showsRecorded(filterOfAddress(reread, "", known), known)).toBe(false);
  });

  test("Recorded or All left to the default follows it", () => {
    const address = addressOfFilter("", NO_FILTER);
    expect(showsRecorded(filterOfAddress(address, "", known), known)).toBe(true);
  });

  test("what it writes reads back the same", () => {
    const filter = {
      search: "",
      category: "body-composition",
      origin: "custom",
      group: "g1",
      show: "recorded",
    } as const;
    expect(filterOfAddress(addressOfFilter("", filter), "", known)).toEqual(filter);
  });
});
