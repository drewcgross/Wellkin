import type { TrainingText } from "../training-text.ts";
import {
  type LevelChoice,
  LEVELS,
  type Offered,
  type RoutineFacet,
  type TimeChoice,
  TIMES,
} from "./routine-filters.ts";

// The words of the routine list's filters, shared by the filters and by what is chosen in them.

/** One value a facet offers. */
export interface FacetChoice {
  value: string;
  /** In the facet, under its legend. */
  label: string;
  /** On its own, among everything chosen: with what it is, unless its words say that already. */
  alone: string;
}

export const FACET_LEGENDS: Record<RoutineFacet, TrainingText> = {
  time: { key: "modules.training.routines.filters.time" },
  level: { key: "modules.training.routines.filters.level" },
  activity: { key: "modules.training.filters.activity" },
  tag: { key: "modules.training.filters.tag" },
};

const TIME_LABELS: Record<TimeChoice, TrainingText> = {
  short: { key: "modules.training.routines.filters.time.short" },
  medium: { key: "modules.training.routines.filters.time.medium" },
  long: { key: "modules.training.routines.filters.time.long" },
  none: { key: "modules.training.routines.time.none" },
};
const LEVEL_LABELS: Record<LevelChoice, TrainingText> = {
  beginner: { key: "modules.training.routines.level.beginner" },
  intermediate: { key: "modules.training.routines.level.intermediate" },
  advanced: { key: "modules.training.routines.level.advanced" },
  unspecified: { key: "modules.training.routines.filters.level.unspecified" },
};

const choice = (value: string, label: string, alone = label): FacetChoice => ({
  value,
  label,
  alone,
});

/** What each facet offers, in the order shown. */
export function facetChoices(
  offered: Offered,
  say: (descriptor: TrainingText) => string,
): Record<RoutineFacet, FacetChoice[]> {
  return {
    time: TIMES.map((time) => choice(time, say(TIME_LABELS[time]))),
    level: LEVELS.map((value) => {
      const level = say(LEVEL_LABELS[value]);
      return choice(
        value,
        level,
        say({ key: "modules.training.routines.filters.chosen.level", values: { level } }),
      );
    }),
    activity: offered.activities.map(({ id, name }) =>
      choice(
        id,
        name,
        say({
          key: "modules.training.routines.filters.chosen.activity",
          values: { activity: name },
        }),
      ),
    ),
    tag: offered.tags.map(({ id, name }) =>
      choice(
        id,
        name,
        say({ key: "modules.training.routines.filters.chosen.tag", values: { tag: name } }),
      ),
    ),
  };
}
