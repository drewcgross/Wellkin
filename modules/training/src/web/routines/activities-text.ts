import { LOCALE } from "@wellkin/core";

const LIST = new Intl.ListFormat(LOCALE, { type: "conjunction" });

const lowerFirst = (name: string) => name.charAt(0).toLocaleLowerCase(LOCALE) + name.slice(1);

/** Activity categories as one phrase: "Cardio and strength". */
export const activitiesText = (activities: readonly { name: string }[]): string =>
  LIST.format(activities.map(({ name }, index) => (index === 0 ? name : lowerFirst(name))));
