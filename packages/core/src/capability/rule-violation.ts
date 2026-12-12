import { z } from "zod";

/**
 * The `details` of a `rule_violation` failure: which input fields broke which business rule, so
 * the UI can show each inline on its field. `field` is the dotted input path (`target.value`);
 * `rule` is a stable id the owning module defines (`outside_limits`). Shared by server and web.
 */
export const ruleViolationDetails = z.object({
  violations: z.array(z.object({ field: z.string(), rule: z.string() })).min(1),
});
export type RuleViolationDetails = z.infer<typeof ruleViolationDetails>;
