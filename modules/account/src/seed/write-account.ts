import { readFileSync } from "node:fs";
import { type Transaction, uuidV5 } from "@wellkin/core/server";
import { z } from "zod";
import { AvatarChoice, email, name, username } from "../account-terms.ts";
import { pictureViolation } from "../server/picture-file.ts";
import { account, picture } from "../server/schema.ts";
import type { SeedAccount } from "./seed-account.ts";

const seedAccount = z.object({
  username,
  email,
  firstName: name.optional().default(null),
  lastName: name.optional().default(null),
  preferredName: name.optional().default(null),
  picture: z.literal(true).optional(),
});

// Fixed forever: changing it changes every seeded picture's id.
const PICTURE_NAMESPACE = "8c2f6a1e-5b7d-4e3a-9f10-6d4b2c8e7a95";

/** A 256×256 WebP, as the avatar dialog prepares an upload: a drawn head and shoulders. */
const samplePicture = () => readFileSync(new URL("./sample-picture.webp", import.meta.url));

/**
 * Writes `userId`'s account straight to the module's table in the caller's seed transaction, whose
 * tracing stamps its history. Throws, so the seed rolls back, on what the account's rules refuse:
 * a malformed username or email, a name too long, or a username or email another user has. With
 * `picture`, stores the sample picture and chooses it, as an upload would.
 */
export async function writeSeedAccount(
  tx: Transaction,
  userId: string,
  seeded: SeedAccount,
  now: Date,
): Promise<void> {
  const { picture: withPicture, ...parsed } = seedAccount.parse(seeded);
  const avatar = withPicture ? AvatarChoice.Picture : AvatarChoice.Initials;
  await tx
    .insert(account)
    .values({ id: userId, ...parsed, avatar, createdAt: now, updatedAt: now });
  if (!withPicture) return;
  const image = samplePicture();
  const rule = pictureViolation(image);
  if (rule) throw new Error(`The sample picture breaks a rule: ${rule}`);
  await tx.insert(picture).values({
    id: uuidV5(userId, PICTURE_NAMESPACE),
    userId,
    image,
    createdAt: now,
    updatedAt: now,
  });
}
