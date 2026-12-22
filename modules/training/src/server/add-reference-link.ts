import { CapabilityError, ErrorCode } from "@wellkin/core";
import { CreateOutcome, defineCapability, outcome } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { REFERENCE_LINKS_MAX, ReferenceLinkRule } from "../reference-links.ts";
import { findOwnExercise } from "./exercise-writes.ts";
import {
  findOwnLink,
  linkOf,
  linksOf,
  referenceLinkFields,
  referenceLinkOutput,
  storedUrl,
} from "./reference-link-store.ts";
import { exercise, referenceLink } from "./schema.ts";

export const addReferenceLink = defineCapability({
  id: "modules.training.addReferenceLink",
  kind: "command",
  description: `Add a reference link to one of the user's own exercises, retired ones included: an https address on a site Wellkin allows, with an optional label. Listed after the exercise's other links. Idempotent on its id: a retry with the same input returns the stored link (outcome \`replayed\`); different input under the same id fails with conflict, and an id another user's link has fails with not_found. Fails with not_found if there is no such exercise or it isn't the user's own (a system exercise's links are an administrator's), and with rule_violation on \`url\` (\`required\`; \`invalid\`: not a web address; \`not_https\`; \`not_allowed\`: a site Wellkin doesn't allow, or an address with credentials or a port) or on \`exercise\` (\`too_many\`) when it already has ${REFERENCE_LINKS_MAX}.`,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description:
        "A UUIDv7 the client makes for the link. Retrying with the same id and input is safe: it adds the link once.",
    }),
    exercise: z.uuid().meta({ description: "The user's own exercise's id." }),
    ...referenceLinkFields,
  }),
  output: referenceLinkOutput,
  async handler(ctx, { id, ...input }) {
    const url = storedUrl(input.url);
    const label = input.label ?? null;
    const own = await findOwnExercise(ctx, input.exercise);
    const [existing] = await ctx.db.select().from(referenceLink).where(eq(referenceLink.id, id));
    if (existing) {
      const stored = await findOwnLink(ctx, id);
      const same =
        stored.exerciseId === own.id &&
        stored.url === url &&
        stored.label === label &&
        stored.deletedAt === null;
      if (!same) throw new CapabilityError(ErrorCode.Conflict, "A different link has this id");
      return outcome(CreateOutcome.Replayed, linkOf(stored));
    }

    // Holds the exercise until this transaction ends, so two adds at once can't pass the limit.
    await ctx.db
      .select({ id: exercise.id })
      .from(exercise)
      .where(eq(exercise.id, own.id))
      .for("update");
    if ((await linksOf(ctx, own.id)).length >= REFERENCE_LINKS_MAX) {
      throw new CapabilityError(ErrorCode.RuleViolation, "Too many reference links", {
        violations: [{ field: "exercise", rule: ReferenceLinkRule.TooMany }],
      });
    }
    const now = ctx.clock.now();
    const [inserted] = await ctx.db
      .insert(referenceLink)
      .values({ id, exerciseId: own.id, url, label, createdAt: now, updatedAt: now })
      .onConflictDoNothing()
      .returning();
    if (!inserted) {
      // A concurrent call with the same id stored it first.
      throw new CapabilityError(ErrorCode.Conflict, "A link was just added with this id");
    }
    return outcome(CreateOutcome.Created, linkOf(inserted));
  },
});
