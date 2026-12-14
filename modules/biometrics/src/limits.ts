// How many of each thing a user may keep (spec #51), shared by the server that enforces the
// limits and the web that names them when a create reaches one.

/** A user makes at most this many custom measures, so reading all of theirs needs no paging. */
export const MAX_CUSTOM_MEASURES = 100;

/** A user has at most this many check-ins, so listing them needs no paging. */
export const MAX_CHECK_INS = 50;

/** A user has at most this many tracking groups, so listing them needs no paging. */
export const MAX_TRACKING_GROUPS = 50;

/** The rule a create breaks, on `id`, when the user already keeps as many as they may. */
export const TOO_MANY = "too_many";
