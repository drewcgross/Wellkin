// Where Biometrics' pages live, for links between them. Routes themselves are declared in the web
// manifest (`web.ts`).

export const OVERVIEW_PATH = "/biometrics";
export const MEASURES_PATH = "/biometrics/measures";
export const NEW_MEASURE_PATH = "/biometrics/measures/new";
export const RECORDINGS_PATH = "/biometrics/recordings";
export const CHECK_INS_PATH = "/biometrics/check-ins";
export const NEW_CHECK_IN_PATH = "/biometrics/check-ins/new";
export const TRACKING_GROUPS_PATH = "/biometrics/tracking-groups";
/** Until the recording sheet arrives, Record opens the recording page. */
export const RECORD_PATH = "/biometrics/record";

/** A measure's detail in Measures. */
export const measurePath = (measure: string) => `${MEASURES_PATH}/${measure}`;
/** The editor of one of the user's custom measures. */
export const editMeasurePath = (measure: string) => `${MEASURES_PATH}/${measure}/edit`;
/** Performs a check-in. */
export const checkInPath = (checkIn: string) => `${CHECK_INS_PATH}/${checkIn}`;
