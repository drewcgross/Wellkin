import { type Transaction, uuidV5 } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { customization, liveVersion, version } from "../server/schema.ts";
import { StoredVersionState, VersionState } from "../version-terms.ts";

/** One sample content version, as the dev seed tells it. */
export interface SeedVersion {
  description: string;
  /** Exactly one of an owner's seeded versions is live. */
  state: VersionState;
  createdAt: Date;
  /** When a live or past version was published; absent on a draft. */
  publishedAt?: Date;
  /** Content entry key to its wording. */
  customizations: Readonly<Record<string, string>>;
}

// Fixed forever: seeded ids are names in it, so a seed run always gives the same rows.
const SEED_NAMESPACE = "3f1c2a52-7f6b-4e0f-9a51-2f4b8f0c7d1e";

/**
 * Writes `versions` of `owner`, numbered from 1 in order, straight to the module's tables as the
 * capabilities would leave them, and points the owner's live version at the live one. The
 * transaction's tracing stamps their history. Leaves an owner that already has any version
 * alone; whether it wrote. Throws, so the seed rolls back, unless exactly one version is live
 * and only published versions have a publish time.
 */
export async function writeSeedVersions(
  tx: Transaction,
  owner: string,
  versions: readonly SeedVersion[],
): Promise<boolean> {
  if (versions.filter(({ state }) => state === VersionState.Live).length !== 1) {
    throw new Error(`Seed versions of ${owner} need exactly one live version`);
  }
  const existing = await tx
    .select({ id: version.id })
    .from(version)
    .where(eq(version.owner, owner))
    .limit(1);
  if (existing.length > 0) return false;

  for (const [index, seeded] of versions.entries()) {
    const number = index + 1;
    const id = uuidV5(`${owner}/version/${number}`, SEED_NAMESPACE);
    const draft = seeded.state === VersionState.Draft;
    if (draft !== (seeded.publishedAt === undefined)) {
      throw new Error(`Seed version ${number} of ${owner} has a publish time iff published`);
    }
    const updatedAt = seeded.publishedAt ?? seeded.createdAt;
    await tx.insert(version).values({
      id,
      owner,
      number,
      description: seeded.description,
      state: draft ? StoredVersionState.Draft : StoredVersionState.Published,
      publishedAt: seeded.publishedAt ?? null,
      createdAt: seeded.createdAt,
      updatedAt,
    });
    const entries = Object.entries(seeded.customizations);
    if (entries.length > 0) {
      await tx.insert(customization).values(
        entries.map(([key, wording]) => ({
          id: uuidV5(`${id}/${key}`, SEED_NAMESPACE),
          versionId: id,
          key,
          wording,
          createdAt: seeded.createdAt,
          updatedAt: seeded.createdAt,
        })),
      );
    }
    if (seeded.state === VersionState.Live) {
      await tx.insert(liveVersion).values({
        id: uuidV5(`${owner}/live`, SEED_NAMESPACE),
        owner,
        versionId: id,
        createdAt: updatedAt,
        updatedAt,
      });
    }
  }
  return true;
}
