import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { afterAll, inject } from "vitest";
import { connectDatabase, type DatabaseConnection } from "../db/database.ts";

export const TEMPLATE_DATABASE = "wellkin_template";

/**
 * A fresh, fully migrated database for one test file, cloned from the run's template.
 * Call once at the top of an `*.int.test.ts` file; the connection closes after the file.
 * Tests within a file isolate by creating their own users, not by rolling back.
 */
export async function createTestDatabase(): Promise<DatabaseConnection> {
  const adminUrl = inject("postgresAdminUrl");
  const name = `test_${randomUUID().replaceAll("-", "")}`;

  const admin = new Client({ connectionString: adminUrl });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${name} TEMPLATE ${TEMPLATE_DATABASE}`);
  } finally {
    await admin.end();
  }

  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const connection = connectDatabase(url.toString());
  afterAll(() => connection.close());
  return connection;
}
