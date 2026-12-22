import { describe, expect, it } from "vitest";
import {
  addressOfFacets,
  addressWithFits,
  addressWithRetired,
  facetsOfAddress,
  fitsOfAddress,
  retiredOfAddress,
} from "./catalogue-address.ts";
import { type FacetOptions, NO_FACETS } from "./exercise-filter.ts";

const OPTIONS: FacetOptions = {
  activity: [{ id: "a-strength", name: "Strength" }],
  family: [{ id: "f-squat", name: "Squat" }],
  muscle: [
    { id: "lats", name: "Lats" },
    { id: "glutes", name: "Glutes" },
  ],
  uses: [{ id: "e-bar", name: "Pull-up bar" }],
  origin: ["system", "private"],
  tag: [{ id: "t-home", name: "Home" }],
};

describe("catalogue address", () => {
  it("reads no facets from an empty address", () => {
    expect(facetsOfAddress("", OPTIONS)).toEqual(NO_FACETS);
  });

  it("writes each chosen value as its own parameter, and reads them back", () => {
    const facets = { ...NO_FACETS, muscle: ["lats", "glutes"], uses: ["e-bar"] };
    const address = addressOfFacets("", facets);
    expect(address).toBe("?muscle=lats&muscle=glutes&uses=e-bar");
    expect(facetsOfAddress(address, OPTIONS)).toEqual(facets);
  });

  it("round-trips every facet", () => {
    const facets = {
      activity: ["a-strength"],
      family: ["f-squat"],
      muscle: ["glutes"],
      uses: ["e-bar"],
      origin: ["private" as const],
      tag: ["t-home"],
    };
    expect(facetsOfAddress(addressOfFacets("", facets), OPTIONS)).toEqual(facets);
  });

  it("drops a value the library doesn't offer, and repeats", () => {
    expect(
      facetsOfAddress("?muscle=lats&muscle=lats&muscle=wings&origin=robot&family=gone", OPTIONS),
    ).toEqual({ ...NO_FACETS, muscle: ["lats"] });
  });

  it("ignores a tag that isn't one of the user's, such as another user's", () => {
    expect(facetsOfAddress("?tag=t-someone-elses&tag=t-home", OPTIONS)).toEqual({
      ...NO_FACETS,
      tag: ["t-home"],
    });
  });

  it("keeps the address's other parameters and leaves out facets turned off", () => {
    expect(addressOfFacets("?muscle=lats&view=x", { ...NO_FACETS, origin: ["system"] })).toBe(
      "?view=x&origin=system",
    );
    expect(addressOfFacets("?muscle=lats", NO_FACETS)).toBe("");
  });
});

describe("Fits my equipment in the address", () => {
  it("is off unless the address turns it on", () => {
    expect(fitsOfAddress("")).toBe(false);
    expect(fitsOfAddress("?fits=nonsense")).toBe(false);
    expect(fitsOfAddress("?muscle=lats&fits=equipment")).toBe(true);
  });

  it("is written beside the facets, which it leaves alone", () => {
    const on = addressWithFits("?muscle=lats", true);
    expect(on).toBe("?muscle=lats&fits=equipment");
    expect(addressOfFacets(on, NO_FACETS)).toBe("?fits=equipment");
    expect(addressWithFits(on, false)).toBe("?muscle=lats");
    expect(addressWithFits("?fits=equipment", false)).toBe("");
  });
});

describe("Show retired in the address", () => {
  it("is off unless the address turns it on", () => {
    expect(retiredOfAddress("")).toBe(false);
    expect(retiredOfAddress("?retired=yes")).toBe(false);
    expect(retiredOfAddress("?muscle=lats&retired=1")).toBe(true);
  });

  it("is written beside the facets, which it leaves alone", () => {
    const on = addressWithRetired("?muscle=lats", true);
    expect(on).toBe("?muscle=lats&retired=1");
    expect(addressOfFacets(on, NO_FACETS)).toBe("?retired=1");
    expect(addressWithRetired(on, false)).toBe("?muscle=lats");
    expect(addressWithRetired("?retired=1", false)).toBe("");
  });
});
