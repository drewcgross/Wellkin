// `pnpm bundle:check`: proves the dev user-switcher never ships (issue #21, "Gating"). Builds the
// SPA for production and fails if the dev-tools marker is in any output file. A development-mode
// build must contain it, so the check cannot pass just because the marker went missing.
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEV_TOOLS_MARKER } from "@wellkin/dev-tools/marker";
import { build } from "vite";

const webRoot = fileURLToPath(new URL("../apps/web/", import.meta.url));

async function bundleContainsMarker(mode: "production" | "development"): Promise<boolean> {
  const outDir = await mkdtemp(join(tmpdir(), `wellkin-bundle-${mode}-`));
  // Vite derives import.meta.env.DEV from NODE_ENV, not from the mode.
  process.env.NODE_ENV = mode;
  try {
    await build({
      root: webRoot,
      mode,
      logLevel: "error",
      build: { outDir, emptyOutDir: true, minify: mode === "production" },
    });
    const files = await readdir(outDir, { recursive: true, withFileTypes: true });
    for (const file of files.filter((entry) => entry.isFile() && /\.(js|html)$/.test(entry.name))) {
      if ((await readFile(join(file.parentPath, file.name), "utf8")).includes(DEV_TOOLS_MARKER)) {
        return true;
      }
    }
    return false;
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
}

if (await bundleContainsMarker("production")) {
  process.stderr.write(`The production bundle contains dev-tools (${DEV_TOOLS_MARKER}).\n`);
  process.exit(1);
}
if (!(await bundleContainsMarker("development"))) {
  process.stderr.write(
    `A development build lacks ${DEV_TOOLS_MARKER}; the check proves nothing.\n`,
  );
  process.exit(1);
}
process.stdout.write("Production bundle has no dev-tools.\n");
