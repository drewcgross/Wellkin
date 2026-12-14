// Where Biometrics' pages live, for links between them. Routes themselves are declared in the web
// manifest (`web.ts`).

export const OVERVIEW_PATH = "/biometrics";
export const MEASURES_PATH = "/biometrics/measures";
export const NEW_MEASURE_PATH = "/biometrics/measures/new";
export const RECORDINGS_PATH = "/biometrics/recordings";
export const CHECK_INS_PATH = "/biometrics/check-ins";
export const NEW_CHECK_IN_PATH = "/biometrics/check-ins/new";
export const TRACKING_GROUPS_PATH = "/biometrics/tracking-groups";
export const NEW_TRACKING_GROUP_PATH = "/biometrics/tracking-groups/new";
/** Until the recording sheet arrives, Record opens the recording page. */
export const RECORD_PATH = "/biometrics/record";

/** A measure's detail in Measures. */
export const measurePath = (measure: string) => `${MEASURES_PATH}/${measure}`;
/** The editor of one of the user's custom measures. */
export const editMeasurePath = (measure: string) => `${MEASURES_PATH}/${measure}/edit`;
/** Performs a check-in. */
export const checkInPath = (checkIn: string) => `${CHECK_INS_PATH}/${checkIn}`;
/** The editor of one of the user's check-ins. */
export const editCheckInPath = (checkIn: string) => `${CHECK_INS_PATH}/${checkIn}/edit`;
/** The editor of one of the user's tracking groups. */
export const editTrackingGroupPath = (group: string) => `${TRACKING_GROUPS_PATH}/${group}/edit`;
/** The search parameter that opens Measures filtered to a tracking group. */
export const TRACKING_GROUP_PARAM = "trackingGroup";
/** Measures, filtered to a tracking group's members. */
export const trackingGroupMeasuresPath = (group: string) =>
  `${MEASURES_PATH}?${new URLSearchParams({ [TRACKING_GROUP_PARAM]: group }).toString()}`;
