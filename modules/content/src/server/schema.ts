import { sql } from "drizzle-orm";
import { check, integer, pgSchema, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import type { StoredVersionState } from "../version-terms.ts";

/** The only schema the system module owns (ADR 0009). Its tables hold content versions. */
export const contentSchema = pgSchema("sys_content");

/**
 * One row per content version of one owner (ADR 0010). `number` counts up per owner and is unique
 * across every row, discarded ones included, so a number is never given to a second version.
 * A discarded draft is soft-deleted (`deleted_at`); a published version never changes. History
 * is kept by core's trigger (`version_history`).
 */
export const version = contentSchema.table(
  "version",
  {
    id: uuid("id").primaryKey(),
    // `core`, `modules.<id>` or `system.<id>`. Kept while its module is dark.
    owner: text("owner").notNull(),
    number: integer("number").notNull(),
    description: text("description"),
    state: text("state").$type<StoredVersionState>().notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    // Written from the injected clock, never a database default, so tests stay deterministic.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    check("version_state_check", sql`${table.state} IN ('draft', 'published')`),
    check(
      "version_published_at_check",
      sql`(${table.state} = 'published') = (${table.publishedAt} IS NOT NULL)`,
    ),
    // Only a draft can be discarded; a version ever published is kept for Make live.
    check(
      "version_discarded_draft_check",
      sql`${table.deletedAt} IS NULL OR ${table.state} = 'draft'`,
    ),
    unique("version_owner_number_unique").on(table.owner, table.number),
  ],
);

/**
 * One customized content entry in one version: its wording replaces the default (ADR 0010).
 * Entries a version doesn't customize have no row; defaults are never copied in. Resetting an
 * entry to its default soft-deletes its row (`deleted_at`), and customizing it again revives that
 * row. A key no longer in its owner's catalogue keeps its row. History is kept by core's trigger.
 */
export const customization = contentSchema.table(
  "customization",
  {
    id: uuid("id").primaryKey(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => version.id),
    key: text("key").notNull(),
    wording: text("wording").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [unique("customization_version_key_unique").on(table.versionId, table.key)],
);

/**
 * The live pointer: one row per owner naming its live version (ADR 0010). Publishing and Make
 * live move it in their transaction, so an owner's wording changes all at once, and core's
 * history trigger (`live_version_history`) records who moved it and when. An owner with no row
 * has no live version: every entry has its default wording.
 */
export const liveVersion = contentSchema.table("live_version", {
  // The history trigger keys history rows by a uuid `id`.
  id: uuid("id").primaryKey(),
  owner: text("owner").notNull().unique("live_version_owner_unique"),
  versionId: uuid("version_id")
    .notNull()
    .references(() => version.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});
