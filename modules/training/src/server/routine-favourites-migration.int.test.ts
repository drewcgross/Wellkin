import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import { migrateAsReleased } from "../seed/released-migrations.ts";

// A database Training was released into before routines had favourites and tags (migrations
// 0000-0008), holding a user's exercise favourites and tags and what became of them since, is then
// migrated to the current schema: they and their history stay as they were (#343, ADR 0013).
const ctx = await createTestContext();
await migrateAsReleased(ctx.db, "0008_routine");
const user = await ctx.createUser();
const written = "2026-02-01T08:00:00Z";
const ids = {
  press: ctx.ids.next(),
  row: ctx.ids.next(),
  routine: ctx.ids.next(),
  favourite: ctx.ids.next(),
  unmarked: ctx.ids.next(),
  gym: ctx.ids.next(),
  home: ctx.ids.next(),
  gymOnPress: ctx.ids.next(),
  homeOnPress: ctx.ids.next(),
};
await ctx.db.transaction(async (tx) => {
  await tx.execute(sql`
    SELECT
      set_config('wellkin.principal_kind', 'user', true),
      set_config('wellkin.principal_id', ${user.id}, true),
      set_config('wellkin.invocation_id', ${ctx.ids.next()}, true),
      set_config('wellkin.correlation_id', ${ctx.ids.next()}, true),
      set_config('wellkin.now', ${written}, true)
  `);
  await tx.execute(sql`
    INSERT INTO mod_training.exercise
      (id, owner_id, name, alternate_names, instructions, primary_muscle_groups,
       secondary_muscle_groups, equipment_requirement, performance_fields, laterality, version,
       created_at, updated_at)
    VALUES
      (${ids.press}, ${user.id}, 'Old press', '{}', '{}', '{}', '{}', 'none', '{repetitions}',
       'bilateral', 1, ${written}, ${written}),
      (${ids.row}, ${user.id}, 'Old row', '{}', '{}', '{}', '{}', 'none', '{repetitions}',
       'bilateral', 1, ${written}, ${written})
  `);
  await tx.execute(sql`
    INSERT INTO mod_training.routine (id, owner_id, name, steps, exercise_ids, created_at, updated_at)
    VALUES (${ids.routine}, ${user.id}, 'Leg day', '[]', '{}', ${written}, ${written})
  `);
  await tx.execute(sql`
    INSERT INTO mod_training.favourite (id, user_id, exercise_id, created_at)
    VALUES (${ids.favourite}, ${user.id}, ${ids.press}, ${written}),
           (${ids.unmarked}, ${user.id}, ${ids.row}, ${written})
  `);
  await tx.execute(sql`DELETE FROM mod_training.favourite WHERE id = ${ids.unmarked}`);
  await tx.execute(sql`
    INSERT INTO mod_training.personal_tag (id, owner_id, name, created_at, updated_at)
    VALUES (${ids.gym}, ${user.id}, 'Gym', ${written}, ${written}),
           (${ids.home}, ${user.id}, 'Garage', ${written}, ${written})
  `);
  await tx.execute(sql`
    UPDATE mod_training.personal_tag SET name = 'Home', version = 2 WHERE id = ${ids.home}
  `);
  await tx.execute(sql`
    INSERT INTO mod_training.exercise_personal_tag (id, personal_tag_id, exercise_id, created_at)
    VALUES (${ids.gymOnPress}, ${ids.gym}, ${ids.press}, ${written}),
           (${ids.homeOnPress}, ${ids.home}, ${ids.press}, ${written})
  `);
  await tx.execute(sql`
    DELETE FROM mod_training.exercise_personal_tag WHERE id = ${ids.homeOnPress}
  `);
});

/** History has no read capability: the tables are the pattern's only observable outcome. */
const read = async (table: string) =>
  (
    await ctx.db.execute(
      sql`SELECT * FROM ${sql.identifier("mod_training")}.${sql.identifier(`${table}_history`)} ORDER BY history_id`,
    )
  ).rows;

async function history() {
  return {
    favourite: await read("favourite"),
    personalTag: await read("personal_tag"),
    exercisePersonalTag: await read("exercise_personal_tag"),
  };
}

const historyBefore = await history();
await migrateModules(ctx.db, [trainingServer]);
const { dispatcher } = ctx.registering([trainingServer]);
const invoke = (id: string, input: object) =>
  dispatcher.invoke(`modules.training.${id}`, input, ctx.as.user(user.id));

describe("migrating to favourites and tags on routines", () => {
  test("keeps every exercise favourite, tag and their history as they were", async () => {
    expect(await invoke("listFavourites", {})).toEqual({
      ok: true,
      value: { exercises: [ids.press], routines: [] },
    });
    expect(await invoke("listPersonalTags", {})).toEqual({
      ok: true,
      value: {
        tags: [
          { id: ids.gym, name: "Gym", version: 1, exercises: [ids.press], routines: [] },
          { id: ids.home, name: "Home", version: 2, exercises: [], routines: [] },
        ],
      },
    });
    // Marked, unmarked; tagged, renamed and taken off.
    expect(historyBefore.favourite).toHaveLength(3);
    expect(historyBefore.personalTag).toHaveLength(3);
    expect(historyBefore.exercisePersonalTag).toHaveLength(3);
    expect(await history()).toEqual(historyBefore);
  });

  test("a tag from before goes on a routine, and a favourite from before still comes off", async () => {
    expect(
      await invoke("addRoutinePersonalTag", { routine: ids.routine, name: "gym" }),
    ).toMatchObject({ ok: true, value: { tag: { id: ids.gym } } });
    expect(await invoke("listPersonalTags", {})).toMatchObject({
      value: { tags: [{ exercises: [ids.press], routines: [ids.routine] }, {}] },
    });
    await invoke("setFavourite", { exercise: ids.press, favourite: false });
    await invoke("setRoutineFavourite", { routine: ids.routine, favourite: true });
    expect(await invoke("listFavourites", {})).toEqual({
      ok: true,
      value: { exercises: [], routines: [ids.routine] },
    });
  });
});
