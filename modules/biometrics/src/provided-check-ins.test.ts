import { describe, expect, test } from "vitest";
import { configuredMeasurements } from "./catalogue.ts";
import { PROVIDED_CHECK_INS, providedCheckIns } from "./provided-check-ins.ts";

describe("providedCheckIns", () => {
  test("with the whole catalogue configured, provides every check-in as declared", () => {
    expect(providedCheckIns(configuredMeasurements())).toEqual(
      PROVIDED_CHECK_INS.map(({ provided, members }) => ({ provided, members: [...members] })),
    );
  });

  test("leaves out a member the deployment's catalogue does not hold, keeping the order", () => {
    const catalogue = configuredMeasurements().filter(({ id }) => id !== "weight");

    expect(providedCheckIns(catalogue)).toEqual([
      { provided: "daily", members: ["resting-heart-rate"] },
      { provided: "weekly", members: ["body-fat", "waist", "hips"] },
      {
        provided: "recovery",
        members: ["resting-heart-rate", "heart-rate-variability", "resting-respiratory-rate"],
      },
    ]);
  });
});
