import { readFile } from "node:fs/promises";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";
import { connectDatabase, migrateCore } from "../db/database.ts";
import { TEMPLATE_DATABASE } from "./test-database.ts";

declare module "vitest" {
  export interface ProvidedContext {
    /** Connection URL of the container's maintenance database, used to clone the template. */
    postgresAdminUrl: string;
  }
}

// Tests run on the same Postgres image as local dev, so the image is read from the
// Compose file rather than defined twice.
export async function composePostgresImage(): Promise<string> {
  const compose = await readFile(
    new URL("../../../../docker-compose.yml", import.meta.url),
    "utf8",
  );
  const image = /^\s*image:\s*(postgres:\S+)\s*$/m.exec(compose)?.[1];
  if (!image) throw new Error("docker-compose.yml declares no postgres image");
  return image;
}

let container: StartedPostgreSqlContainer | undefined;

/** One Postgres per run; migrations run once into the template every test file clones. */
export async function setup(project: TestProject): Promise<void> {
  // A throwaway database needs no crash safety. Waiting on disk syncs made integration tests
  // take 2.5–5.2 s under parallel runs (0.5–1.4 s without), past vitest's 5 s timeout.
  container = await new PostgreSqlContainer(await composePostgresImage())
    .withDatabase(TEMPLATE_DATABASE)
    .withCommand([
      "postgres",
      "-c",
      "fsync=off",
      "-c",
      "synchronous_commit=off",
      "-c",
      "full_page_writes=off",
    ])
    .start();

  const template = connectDatabase(container.getConnectionUri());
  try {
    await migrateCore(template.db);
  } finally {
    // CREATE DATABASE … TEMPLATE fails while any session is connected to the template.
    await template.close();
  }

  const admin = new URL(container.getConnectionUri());
  admin.pathname = "/postgres";
  project.provide("postgresAdminUrl", admin.toString());
}

export async function teardown(): Promise<void> {
  await container?.stop();
}
