// Where Goals' pages live: the web manifest (`web.ts`) declares its routes from these, passing a
// route parameter (":id") where a page takes one, and pages link to each other by them.

export const GOALS_PATH = "/goals";
export const NEW_GOAL_PATH = "/goals/new";
/** The search parameter that picks the Past list over the Active one. */
export const TAB_PARAM = "tab";
export const PAST_TAB = "past";
/** The Past list: closed goals. */
export const PAST_GOALS_PATH = `${GOALS_PATH}?${TAB_PARAM}=${PAST_TAB}`;

/** One goal's page. */
export const goalPath = (id: string) => `${GOALS_PATH}/${id}`;
/** The editor of an active goal. */
export const editGoalPath = (id: string) => `${GOALS_PATH}/${id}/edit`;
