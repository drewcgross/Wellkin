// The stack's web part: the SPA built once in development mode (so the dev user switcher is in
// it), served by a small static server that proxies /api to an API server. Several servers can
// serve one build, each in front of its own API server.
import { createReadStream } from "node:fs";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { createServer, type IncomingMessage, request, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const webRoot = fileURLToPath(new URL("../apps/web/", import.meta.url));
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

export interface WebBuild {
  dir: string;
  remove: () => Promise<void>;
}

/** Builds the SPA in development mode into a fresh temporary directory. */
export async function buildWeb(): Promise<WebBuild> {
  const dir = await mkdtemp(join(tmpdir(), "wellkin-e2e-web-"));
  const remove = () => rm(dir, { recursive: true, force: true });
  // Vite derives import.meta.env.DEV from NODE_ENV, not from the mode.
  const nodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    await build({
      root: webRoot,
      mode: "development",
      logLevel: "error",
      build: { outDir: dir, emptyOutDir: true, minify: false },
    });
  } catch (error) {
    await remove();
    throw error;
  } finally {
    if (nodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = nodeEnv;
  }
  return { dir, remove };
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
  res.writeHead(200, {
    "content-type": CONTENT_TYPES[extname(path)] ?? "application/octet-stream",
  });
  createReadStream(path).pipe(res);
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
