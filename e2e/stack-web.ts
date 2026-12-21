// The stack's web part: the SPA built in development mode (so the dev user switcher is in it),
// reused from the setup cache while its inputs are unchanged, served by a small static server
// that proxies /api to an API server. Several servers can serve one build, each in front of its
// own API server.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type IncomingMessage, request, type ServerResponse } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isWebBuildInput, WEB_BUILD_IGNORED_INPUTS, webBuildKey } from "./setup-cache-key.ts";
import { cachedArtifact, checkoutFiles } from "./setup-cache.ts";
import { logSetup, timed } from "./setup-timing.ts";

const webRoot = fileURLToPath(new URL("../apps/web/", import.meta.url));
const viteCli = fileURLToPath(new URL("../node_modules/vite/bin/vite.js", import.meta.url));
const BUILD_TIMEOUT_MS = 180_000;
const PROXY_TIMEOUT_MS = 30_000;

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

// Development mode keeps the dev user switcher in the build; unminified, it builds faster.
const WEB_BUILD_ARGS = ["--mode", "development", "--minify", "false"];

/**
 * Runs Vite's build in a child process, because Vite reads and sets `process.env.NODE_ENV`, which
 * the seeding that runs beside the build in this process reads too. NODE_ENV, not the mode, is
 * what Vite derives import.meta.env.DEV from.
 */
async function viteBuild(outDir: string): Promise<void> {
  const child = spawn(
    process.execPath,
    [
      viteCli,
      "build",
      ...WEB_BUILD_ARGS,
      "--outDir",
      outDir,
      "--emptyOutDir",
      "--logLevel",
      "error",
    ],
    {
      cwd: webRoot,
      env: { ...process.env, NODE_ENV: "development" },
      stdio: ["ignore", "inherit", "inherit"],
      timeout: BUILD_TIMEOUT_MS,
    },
  );
  await once(child, "exit");
  if (child.exitCode !== 0) {
    throw new Error(`The web build failed (exit ${child.exitCode ?? child.signalCode})`);
  }
}

/** The key the web build of the checkout as it is on disk is cached under. */
export async function currentWebBuildKey(): Promise<string> {
  const files = await checkoutFiles(isWebBuildInput, WEB_BUILD_IGNORED_INPUTS);
  return webBuildKey(files, WEB_BUILD_ARGS);
}

/** Where web builds are cached, relative to the repository root (gitignored). */
export const WEB_BUILD_CACHE_DIR = ".cache/e2e/web-build";

/**
 * The SPA built in development mode from the checkout as it is: the cached build when its inputs
 * are unchanged, otherwise a fresh one, which is cached. Resolves to the build's directory.
 */
export async function buildWeb(): Promise<string> {
  const build = await timed("web build", async () =>
    cachedArtifact(WEB_BUILD_CACHE_DIR, await currentWebBuildKey(), viteBuild),
  );
  logSetup(`web build ${build.reused ? "reused from" : "cached in"} ${build.dir}`);
  return build.dir;
}

function proxy(apiPort: number, req: IncomingMessage, res: ServerResponse): void {
  const upstream = request(
    { host: "localhost", port: apiPort, path: req.url, method: req.method, headers: req.headers },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );
  upstream.setTimeout(PROXY_TIMEOUT_MS, () => upstream.destroy(new Error("API timed out")));
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(upstream);
}

/** The built file a path names, or the SPA's index.html for a route the client renders. */
async function fileFor(dir: string, url: string): Promise<string> {
  const { pathname } = new URL(url, "http://localhost");
  const path = normalize(join(dir, decodeURIComponent(pathname)));
  if (path.startsWith(dir + sep)) {
    const found = await stat(path).catch(() => null);
    if (found?.isFile()) return path;
  }
  return join(dir, "index.html");
}

async function serveFile(dir: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const path = await fileFor(dir, req.url ?? "/");
  const file = createReadStream(path);
  // A file that can't be read is a 500 if nothing was sent yet; part-way through, the response is
  // cut short, so the browser sees a failed load rather than a truncated file.
  file.on("error", () => {
    if (res.headersSent) res.destroy();
    else res.writeHead(500).end();
  });
  file.once("open", () => {
    res.writeHead(200, {
      "content-type": CONTENT_TYPES[extname(path)] ?? "application/octet-stream",
    });
    file.pipe(res);
  });
}

export interface WebServer {
  url: string;
  stop: () => Promise<void>;
}

/** Serves `dir` (a {@link buildWeb} output) on `port`, proxying /api to `apiPort`. */
export async function serveWeb(dir: string, port: number, apiPort: number): Promise<WebServer> {
  const root = normalize(dir);
  const server = createServer((req, res) => {
    if (req.url === "/api" || req.url?.startsWith("/api/")) {
      proxy(apiPort, req, res);
      return;
    }
    serveFile(root, req, res).catch(() => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "localhost", () => {
      server.off("error", reject);
      resolve();
    });
  });
  return {
    url: `http://localhost:${port}`,
    stop: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        // Browsers keep connections open; close() alone would wait on them.
        server.closeAllConnections();
      }),
  };
}
