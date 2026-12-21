/* oxlint-disable -- PROTOTYPE (#242): throwaway, never merged. */
// PROTOTYPE (#242 Anatomy illustration). Throwaway: never merged.
// Run `pnpm storybook` and open Prototype/Anatomy illustration. Light silhouette only.
// Stories: the five validation exercises on page and card backgrounds, each muscle group alone,
// all groups, and the Exercise Library detail (with and without muscle information); use the
// toolbar viewport for phone width.
import preview from "../../../../../.storybook/preview.tsx";
import { AnatomyPanel, Figure, MUSCLE_GROUPS, type Worked } from "./anatomy-figure.tsx";

const EXAMPLES: { name: string; worked: Worked }[] = [
  {
    name: "Push-up",
    worked: {
      chest: "primary",
      triceps: "primary",
      shoulders: "secondary",
      abdominals: "secondary",
    },
  },
  {
    name: "Pull-up",
    worked: {
      lats: "primary",
      "upper back": "primary",
      biceps: "secondary",
      forearms: "secondary",
    },
  },
  {
    name: "Back squat",
    worked: {
      quadriceps: "primary",
      glutes: "primary",
      adductors: "secondary",
      hamstrings: "secondary",
      "lower back": "secondary",
    },
  },
  {
    name: "Overhead press",
    worked: {
      shoulders: "primary",
      triceps: "primary",
      traps: "secondary",
      abdominals: "secondary",
    },
  },
  {
    name: "Plank",
    worked: {
      abdominals: "primary",
      obliques: "secondary",
      shoulders: "secondary",
      glutes: "secondary",
      quadriceps: "secondary",
    },
  },
];

function Examples() {
  return (
    <div className="flex flex-col gap-8 p-6 md:p-8">
      <h2 className="font-heading text-lg">On the page background</h2>
      <div className="grid gap-8 lg:grid-cols-2">
        {EXAMPLES.map(({ name, worked }) => (
          <div key={name} className="flex flex-col gap-2">
            <h3 className="text-text-muted text-sm font-medium">{name}</h3>
            <AnatomyPanel worked={worked} />
          </div>
        ))}
      </div>
      <h2 className="font-heading text-lg">On a card</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {EXAMPLES.map(({ name, worked }) => (
          <div
            key={name}
            className="border-border bg-surface flex flex-col gap-2 rounded-lg border p-4"
          >
            <h3 className="text-text-muted text-sm font-medium">{name}</h3>
            <AnatomyPanel worked={worked} />
          </div>
        ))}
      </div>
    </div>
  );
}

function EachGroup() {
  return (
    <div className="flex flex-wrap gap-6 p-6">
      {MUSCLE_GROUPS.map((group) => (
        <div key={group} className="flex flex-col items-center gap-1">
          <div className="flex gap-1">
            <Figure side="front" worked={{ [group]: "primary" }} height={168} />
            <Figure side="back" worked={{ [group]: "primary" }} height={168} />
          </div>
          <span className="text-sm">{group.charAt(0).toUpperCase() + group.slice(1)}</span>
        </div>
      ))}
    </div>
  );
}

function All() {
  const allPrimary = Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, "primary"])) as Worked;
  const alternating = Object.fromEntries(
    MUSCLE_GROUPS.map((g, i) => [g, i % 2 === 0 ? "primary" : "secondary"]),
  ) as Worked;
  return (
    <div className="flex flex-col gap-8 p-6">
      <h2 className="font-heading text-lg">Every group primary</h2>
      <AnatomyPanel worked={allPrimary} height={360} />
      <h2 className="font-heading text-lg">Alternating primary and secondary</h2>
      <AnatomyPanel worked={alternating} height={360} />
    </div>
  );
}

// A stand-in for the accepted Exercise Library detail: one information region with the figure as
// its focal point, the facts in large type and quieter metadata below.
function Detail({ name, worked }: { name: string; worked: Worked }) {
  return (
    <div className="@container mx-auto flex max-w-4xl flex-col gap-6 p-4 md:p-8">
      <h1 className="font-heading text-text-strong text-2xl">{name}</h1>
      <section className="border-border bg-surface flex flex-col gap-6 rounded-lg border p-5 @2xl:flex-row @2xl:items-center">
        <div className="@2xl:hidden">
          <AnatomyPanel worked={worked} height={192} stack />
        </div>
        <div className="hidden @2xl:block">
          <AnatomyPanel worked={worked} />
        </div>
        <dl className="flex flex-col gap-3 @2xl:ml-auto">
          <div>
            <dt className="text-text-muted text-sm">Activity</dt>
            <dd className="font-heading text-xl">Strength</dd>
          </div>
          <div>
            <dt className="text-text-muted text-sm">Equipment</dt>
            <dd className="font-heading text-xl">None</dd>
          </div>
          <div className="text-text-muted text-sm">Bodyweight · Both sides together</div>
        </dl>
      </section>
    </div>
  );
}

const meta = preview.meta({
  title: "Prototype/Anatomy illustration",
  parameters: { layout: "fullscreen" },
});

export const ValidationExercises = meta.story({ render: () => <Examples /> });
export const EachMuscleGroup = meta.story({ render: () => <EachGroup /> });
export const AllMuscleGroups = meta.story({ render: () => <All /> });
export const DetailPushUp = meta.story({
  render: () => <Detail name="Push-up" worked={EXAMPLES[0]!.worked} />,
});
export const DetailPlank = meta.story({
  render: () => <Detail name="Plank" worked={EXAMPLES[4]!.worked} />,
});
export const DetailNoMuscleInformation = meta.story({
  render: () => <Detail name="Running" worked={{}} />,
});
