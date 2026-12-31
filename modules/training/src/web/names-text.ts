import { LOCALE } from "@wellkin/core";

const LIST = new Intl.ListFormat(LOCALE, { type: "conjunction" });

/** `name` as it reads inside a sentence; one that starts with an acronym ("MMA gloves") stays. */
export const lowerFirst = (name: string) =>
  /^\p{Lu}{2}/u.test(name) ? name : name.charAt(0).toLocaleLowerCase(LOCALE) + name.slice(1);

/** `names` as one phrase inside a sentence: "leg press and lat pulldown". */
export const phraseOf = (names: readonly string[]): string => LIST.format(names.map(lowerFirst));

/** `names` as one phrase that starts a line: "Chest, triceps, and lats". */
export const listOf = (names: readonly string[]): string =>
  LIST.format(names.map((name, index) => (index === 0 ? name : lowerFirst(name))));

/** Exercise names as one phrase, each as written: it may hold a proper name, or be the user's. */
export const exercisesText = (names: readonly string[]): string => LIST.format(names);

/** Activity categories as one phrase: "Cardio and strength". */
export const activitiesText = (activities: readonly { name: string }[]): string =>
  listOf(activities.map(({ name }) => name));
