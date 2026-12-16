import {
  CapabilityError,
  type ContentMetadata,
  DialogPart,
  type EntryMetadata,
  ErrorCode,
  NotificationKind,
  type ParameterMetadata,
  Presentation,
  parametersOf,
  presentationOf,
} from "@wellkin/core";
import { type CapabilityContext, contentOwners, type ServerModule } from "@wellkin/core/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { checkWording, type EntryParameter, keyGroupOf } from "../wording.ts";
import { liveVersionOf, type VersionRow } from "./content-version.ts";
import { customization } from "./schema.ts";

// How the entry capabilities find and present one version's content entries (ADR 0010): the
// owner's catalogue supplies every entry and its default, the version only its customizations.

/** The input field naming one content entry. */
export const keyField = z.string().min(1).meta({
  description: "The content entry's key, such as `modules.biometrics.tabs.overview`.",
});

/** One customization as a capability returns it: the content entry's key and its ICU wording. */
export const customizationOutput = z.object({ key: z.string(), wording: z.string() });

export const entryOutput = z.object({
  key: z.string(),
  group: z.string().meta({
    description: "The key group: the key's first segment after the owner, such as `tabs`.",
  }),
  presentation: z.enum(Object.values(Presentation)).meta({
    description: "How the entry reaches the user; page text unless its owner declares otherwise.",
  }),
  defaultWording: z.string().meta({ description: "The wording Wellkin supplies, as ICU." }),
  wording: z.string().meta({
    description: "The version's wording: its customization, or the default when it has none.",
  }),
  customized: z.boolean().meta({ description: "Whether the version customizes the entry." }),
  invalid: z.boolean().meta({
    description:
      "Whether the version's customization no longer fits the entry, such as by using a parameter the default wording no longer receives. It is kept, but the default wording applies in its place.",
  }),
  liveWording: z.string().meta({
    description:
      "The wording users see now: the live version's customization, or the default when it has none, its customization is invalid, or there is no live version.",
  }),
  parameters: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().nullable(),
        sample: z.union([z.string(), z.number()]).nullable(),
      }),
    )
    .meta({ description: "The ICU parameters the default wording uses, in order, explained." }),
  runtimeDescription: z.string().nullable().meta({
    description:
      "Where the entry shows, for a key the application builds at runtime (such as a measurement's name by its id); null for any other key.",
  }),
  dialog: z
    .object({ group: z.string(), part: z.enum(Object.values(DialogPart)) })
    .nullable()
    .meta({
      description:
        "For a dialog entry, its dialog group and its part there (title, description or action): the group's entries make up one dialog. Null for any other entry.",
    }),
  notification: z
    .object({ kind: z.enum(Object.values(NotificationKind)) })
    .nullable()
    .meta({
      description:
        "For a notification, whether it shows as a success or an error. Null for any other entry.",
    }),
});
export type EntryOutput = z.infer<typeof entryOutput>;

/** A registered owner's catalogue and metadata. */
export interface OwnerContent {
  owner: string;
  catalogue: Readonly<Record<string, string>>;
  metadata: ContentMetadata | undefined;
}

/** The catalogue of `version`'s owner, or `not_found` while its module is dark. */
export function ownerContent(registered: readonly ServerModule[], row: VersionRow): OwnerContent {
  const listed = contentOwners(registered).find(({ owner }) => owner === row.owner);
  if (!listed) {
    throw new CapabilityError(ErrorCode.NotFound, "No such content owner", { owner: row.owner });
  }
  return { owner: listed.owner, catalogue: listed.catalogue, metadata: listed.metadata };
}

/** The default wording of `key`, or `not_found` for a key the owner doesn't have. */
export function defaultWording(content: OwnerContent, key: string): string {
  const wording = content.catalogue[key];
  if (wording === undefined) {
    throw new CapabilityError(ErrorCode.NotFound, "No such content entry", { key });
  }
  return wording;
}

/** The parameters `key`'s default wording uses, with their declared descriptions and samples. */
export function parametersOfEntry(content: OwnerContent, key: string): EntryParameter[] {
  const declared: Readonly<Record<string, ParameterMetadata | undefined>> =
    metadataOf(content, key)?.parameters ?? {};
  return [...parametersOf(defaultWording(content, key))].map((name) => ({
    name,
    description: declared[name]?.description ?? null,
    sample: declared[name]?.sample ?? null,
  }));
}

/** A notification's kind, a success unless its metadata says otherwise; null for other entries. */
function notificationOf(content: OwnerContent, key: string): { kind: NotificationKind } | null {
  if (presentationOf(content.metadata, key) !== Presentation.Notification) return null;
  return { kind: metadataOf(content, key)?.notification?.kind ?? NotificationKind.Success };
}

function metadataOf(content: OwnerContent, key: string): EntryMetadata | undefined {
  const entries: Readonly<Record<string, EntryMetadata | undefined>> =
    content.metadata?.entries ?? {};
  return entries[key];
}

/**
 * The wording `key` shows with customization `wording`: the customization if it still fits the
 * entry's parameters, else the default, as users' apps render it.
 */
export function effectiveWording(
  content: OwnerContent,
  key: string,
  wording: string | undefined,
): string {
  const fallback = defaultWording(content, key);
  if (wording === undefined) return fallback;
  return checkWording(parametersOfEntry(content, key), wording).ok ? wording : fallback;
}

/**
 * `key` as the version presents it, with `wording` its customization if it has one, and
 * `liveWording` the live version's.
 */
export function entryOf(
  content: OwnerContent,
  key: string,
  wording: string | undefined,
  liveWording: string | undefined,
) {
  const fallback = defaultWording(content, key);
  const parameters = parametersOfEntry(content, key);
  const fits = (customized: string) => checkWording(parameters, customized).ok;
  return {
    key,
    group: keyGroupOf(content.owner, key),
    presentation: presentationOf(content.metadata, key),
    defaultWording: fallback,
    wording: wording ?? fallback,
    customized: wording !== undefined,
    invalid: wording !== undefined && !fits(wording),
    liveWording: effectiveWording(content, key, liveWording),
    parameters,
    runtimeDescription: metadataOf(content, key)?.runtime?.description ?? null,
    dialog: metadataOf(content, key)?.dialog ?? null,
    notification: notificationOf(content, key),
  } satisfies EntryOutput;
}

/** The version's customizations by key, removed ones excluded. */
export async function customizationsOf(
  ctx: CapabilityContext,
  id: string,
  key?: string,
): Promise<Map<string, string>> {
  const rows = await ctx.db
    .select({ key: customization.key, wording: customization.wording })
    .from(customization)
    .where(
      and(
        eq(customization.versionId, id),
        isNull(customization.deletedAt),
        key === undefined ? undefined : eq(customization.key, key),
      ),
    );
  return new Map(rows.map((row) => [row.key, row.wording]));
}

/** The customizations of `owner`'s live version by key, as `customizationsOf`; none without one. */
export async function liveCustomizationsOf(
  ctx: CapabilityContext,
  owner: string,
  key?: string,
): Promise<Map<string, string>> {
  const live = await liveVersionOf(ctx, owner);
  return live ? customizationsOf(ctx, live.id, key) : new Map();
}

/**
 * Makes `wording` the version's customization of `key`, or removes the customization when null.
 * One row per version and key: a removed row is revived by the next customization. Concurrent
 * saves of one entry each write in turn, so the last one wins.
 */
export async function storeWording(
  ctx: CapabilityContext,
  versionId: string,
  key: string,
  wording: string | null,
): Promise<void> {
  const now = ctx.clock.now();
  if (wording === null) {
    await ctx.db
      .update(customization)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(customization.versionId, versionId),
          eq(customization.key, key),
          isNull(customization.deletedAt),
        ),
      );
    return;
  }
  await ctx.db
    .insert(customization)
    .values({ id: ctx.ids.next(), versionId, key, wording, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: [customization.versionId, customization.key],
      set: { wording, updatedAt: now, deletedAt: null },
    });
}
