// The content version vocabulary shared by the module's server and web halves (ADR 0010).

/** The only stored states: a draft can change, a published version never does. */
export const StoredVersionState = { Draft: "draft", Published: "published" } as const;
export type StoredVersionState = (typeof StoredVersionState)[keyof typeof StoredVersionState];

/**
 * What administrators see. Live and past are derived from a published version and the owner's
 * live pointer, never stored.
 */
export const VersionState = { Draft: "draft", Live: "live", Past: "past" } as const;
export type VersionState = (typeof VersionState)[keyof typeof VersionState];

/** The longest description a version may have, in characters. */
export const DESCRIPTION_MAX = 200;
