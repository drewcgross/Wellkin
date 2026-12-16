import { z } from "zod";

// What an account and personal details may hold, shared by the module's capabilities, its seed
// writer and its migration's database checks, which repeat these rules.

/** The module's id, as its web and server manifests register it. */
export const ACCOUNT_MODULE_ID = "account";

/** 3–32 characters from a–z, 0–9, `.`, `_` and `-`, in either case. Unique ignoring case. */
export const USERNAME = /^[A-Za-z0-9._-]{3,32}$/;

/** A basic format check: one `@`, a dot in the domain, no whitespace. */
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The longest first, last or preferred name, in characters. */
export const NAME_MAX = 100;

/** The longest pronouns, in characters. */
export const PRONOUNS_MAX = 40;

export const username = z.string().regex(USERNAME);

/** Stored lowercase, so uniqueness ignores case. */
export const email = z.string().trim().toLowerCase().max(254).regex(EMAIL);

/** Optional: blank is stored as absent (null). */
export const name = z
  .string()
  .trim()
  .max(NAME_MAX)
  .nullable()
  .transform((value) => (value === "" ? null : value));

/** What the avatar shows: the user's initials, the default, or a picture they uploaded. */
export const AvatarChoice = { Initials: "initials", Picture: "picture" } as const;
export type AvatarChoice = (typeof AvatarChoice)[keyof typeof AvatarChoice];

/** The largest avatar picture the server stores, in bytes: 200 KB. */
export const PICTURE_MAX_BYTES = 200 * 1024;

/** Why an uploaded avatar picture is refused. */
export const PictureRule = {
  /** Not a WebP file: its signature is missing or doesn't match its length. */
  NotWebp: "not_webp",
  TooLarge: "too_large",
} as const;
export type PictureRule = (typeof PictureRule)[keyof typeof PictureRule];

/** Why an avatar choice is refused. */
export const AvatarRule = { NoPicture: "no_picture" } as const;
