// Where Biometrics' pages live: the web manifest (`web.ts`) declares its routes from these, passing
// a route parameter (":measurement") where a page takes one, and pages link to each other by them.

export const OVERVIEW_PATH = "/biometrics";
export const MEASUREMENTS_PATH = "/biometrics/measurements";
export const NEW_MEASUREMENT_PATH = "/biometrics/measurements/new";
export const RECORDINGS_PATH = "/biometrics/recordings";
export const CHECK_INS_PATH = "/biometrics/check-ins";
export const NEW_CHECK_IN_PATH = "/biometrics/check-ins/new";
export const TRACKING_GROUPS_PATH = "/biometrics/tracking-groups";
export const NEW_TRACKING_GROUP_PATH = "/biometrics/tracking-groups/new";

/** A measurement's detail in Measurements. */
export const measurementPath = (measurement: string) => `${MEASUREMENTS_PATH}/${measurement}`;
/** The editor of one of the user's custom measurements. */
export const editMeasurementPath = (measurement: string) =>
  `${MEASUREMENTS_PATH}/${measurement}/edit`;
/** A check-in, performed in the recording sheet over the check-ins. */
export const checkInPath = (checkIn: string) => `${CHECK_INS_PATH}/${checkIn}`;
/** The editor of one of the user's check-ins. */
export const editCheckInPath = (checkIn: string) => `${CHECK_INS_PATH}/${checkIn}/edit`;
/** The editor of one of the user's tracking groups. */
export const editTrackingGroupPath = (group: string) => `${TRACKING_GROUPS_PATH}/${group}/edit`;
/** The search parameter that opens Measurements filtered to a tracking group. */
export const TRACKING_GROUP_PARAM = "trackingGroup";
/** Measurements, filtered to a tracking group's members. */
export const trackingGroupMeasurementsPath = (group: string) =>
  `${MEASUREMENTS_PATH}?${new URLSearchParams({ [TRACKING_GROUP_PARAM]: group }).toString()}`;
