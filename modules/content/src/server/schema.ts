import { pgSchema } from "drizzle-orm/pg-core";

/** The only schema the system module owns (ADR 0009). Its tables hold content versions. */
export const contentSchema = pgSchema("sys_content");
