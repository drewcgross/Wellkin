import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { trainingMessages } from "../../messages.ts";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import {
  FigurePair,
  MuscleFigure,
  MusclesPanel,
  type MusclesWorked,
  MuscleThumbnail,
} from "./muscle-figure.tsx";

// The validation set from #242: the illustration is checked on these, on the page and on a card,
// at desktop and phone widths, so a change to the artwork is checked on the same ones.

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

const VALIDATION: { name: string; worked: MusclesWorked }[] = [
  {
    name: "Push-up",
    worked: { primary: ["chest", "triceps"], secondary: ["shoulders", "abdominals"] },
  },
  {
    name: "Pull-up",
    worked: { primary: ["lats", "upper-back"], secondary: ["biceps", "forearms"] },
  },
  {
    name: "Back squat",
    worked: {
      primary: ["quadriceps", "glutes"],
      secondary: ["adductors", "hamstrings", "lower-back"],
    },
  },
  {
    name: "Overhead press",
    worked: { primary: ["shoulders", "triceps"], secondary: ["traps", "abdominals"] },
  },
  {
    name: "Plank",
    worked: {
      primary: ["abdominals"],
      secondary: ["obliques", "shoulders", "glutes", "quadriceps"],
    },
  },
];

const ids = MUSCLE_GROUPS.map((group) => group.id);

function Texted({ children }: { children: React.ReactNode }) {
  return (
    <TextProvider render={renderText}>
      <div className="@container flex flex-col gap-8 p-6">{children}</div>
    </TextProvider>
  );
}

function Validation() {
  return (
    <Texted>
      <h2 className="text-lg">On the page</h2>
      <div className="grid gap-8 lg:grid-cols-2">
        {VALIDATION.map(({ name, worked }) => (
          <div key={name} className="@container flex flex-col gap-2">
            <h3 className="text-text-muted text-sm">{name}</h3>
            <MusclesPanel worked={worked} />
          </div>
        ))}
      </div>
      <h2 className="text-lg">On a card</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {VALIDATION.map(({ name, worked }) => (
          <div key={name} className="card @container flex flex-col gap-2 p-5">
            <h3 className="text-text-muted text-sm">{name}</h3>
            <MusclesPanel worked={worked} />
          </div>
        ))}
      </div>
    </Texted>
  );
}

function EachGroup() {
  return (
    <Texted>
      <ul className="flex flex-wrap gap-6">
        {MUSCLE_GROUPS.map((group) => (
          <li key={group.id} className="flex flex-col items-center gap-1">
            <div aria-hidden className="flex gap-1">
              <MuscleFigure side="front" worked={{ primary: [group.id], secondary: [] }} />
              <MuscleFigure side="back" worked={{ primary: [group.id], secondary: [] }} />
            </div>
            <span className="text-sm">{group.name}</span>
          </li>
        ))}
      </ul>
    </Texted>
  );
}

function AllGroups() {
  return (
    <Texted>
      <h2 className="text-lg">Every group primary</h2>
      <MusclesPanel worked={{ primary: ids, secondary: [] }} />
      <h2 className="text-lg">Alternating primary and secondary</h2>
      <MusclesPanel
        worked={{
          primary: ids.filter((_, index) => index % 2 === 0),
          secondary: ids.filter((_, index) => index % 2 === 1),
        }}
      />
    </Texted>
  );
}

function ForRoutines() {
  return (
    <Texted>
      <ul className="flex flex-wrap gap-8">
        {VALIDATION.map(({ name, worked }) => (
          <li key={name} className="flex flex-col items-center gap-2">
            <div aria-hidden className="flex items-end gap-6">
              <MuscleFigure side="front" worked={worked} size="routine" />
              <MuscleFigure side="back" worked={worked} size="routine" />
              <MuscleThumbnail primary={worked.primary} />
            </div>
            <span className="text-sm">{name}</span>
          </li>
        ))}
      </ul>
    </Texted>
  );
}

function Choosing() {
  const [avoided, setAvoided] = useState<readonly string[]>(["lower-back"]);
  return (
    <Texted>
      {(["panel", "sheet"] as const).map((size) => (
        <FigurePair
          key={size}
          size={size}
          worked={{ primary: ["chest"], secondary: ["glutes", "quadriceps"] }}
          avoided={avoided}
          onPick={(id) => setAvoided((was) => [...was, id])}
        />
      ))}
      <div className="flex justify-center">
        <MuscleThumbnail primary={["chest"]} sought={["lower-back"]} />
      </div>
    </Texted>
  );
}

const meta = preview.meta({
  title: "Training/Muscle figure",
  parameters: { layout: "fullscreen" },
});

export const ValidationExercises = meta.story({
  render: () => <Validation />,
  play: async ({ canvas }) => {
    const groups = canvas.getAllByRole("group", { name: "Muscle groups" });
    await expect(groups).toHaveLength(VALIDATION.length * 2);
    await expect(within(groups[0]!).getByText("Chest and triceps")).toBeVisible();
  },
});

// Each group alone, primary, so every region shows where it lies.
export const EachMuscleGroup = meta.story({
  render: () => <EachGroup />,
  play: async ({ canvas }) => {
    const shown = canvas
      .getAllByRole("listitem")
      .filter((item) => item.querySelector("path.fill-figure-primary") !== null);
    await expect(shown).toHaveLength(MUSCLE_GROUPS.length);
  },
});

export const AllMuscleGroups = meta.story({
  render: () => <AllGroups />,
  play: async ({ canvas }) => {
    const [allPrimary] = canvas.getAllByRole("group", { name: "Muscle groups" });
    await expect(within(allPrimary!).queryByText("Secondary")).toBeNull();
  },
});

// The sizes a routine's page and its row in the list use; the row shows primary groups only.
export const RoutineSizes = meta.story({
  render: () => <ForRoutines />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(VALIDATION.length);
  },
});

// Choosing muscles beside the routine list: chosen to work, tinted for context, and hatched to
// avoid. A click on a region picks its group on both sizes.
export const ChoosingMuscles = meta.story({
  render: () => <Choosing />,
  play: async ({ canvasElement }) => {
    const hatched = (id: string) =>
      [...canvasElement.querySelectorAll(`[data-muscle="${id}"]`)].every((region) =>
        region.getAttribute("fill")?.startsWith("url(#"),
      );
    await expect(hatched("lower-back")).toBe(true);
    await expect(hatched("calves")).toBe(false);
    await userEvent.click(canvasElement.querySelector('[data-muscle="calves"]')!);
    await expect(hatched("calves")).toBe(true);
  },
});
