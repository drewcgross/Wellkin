/**
 * Every capability that maintains Training's system data: global, so it never takes a user
 * subject, and for administrators only (ADR 0008, ADR 0012). Spread into each definition.
 */
export const ADMINISTRATOR_ONLY = { scope: "global", requiresAdministrator: true } as const;
