// `pnpm --silent e2e:cache-keys`: prints where each E2E setup cache lives and the key its entry
// for the checkout as it is on disk goes under, one `name=value` per line, the form GitHub
// Actions reads step outputs in. CI restores and saves the cache under the keys local runs use:
//
//   web-build-dir=.cache/e2e/web-build
//   web-build-key=<hash>
import { currentWebBuildKey, WEB_BUILD_CACHE_DIR } from "../e2e/stack-web.ts";

process.stdout.write(`web-build-dir=${WEB_BUILD_CACHE_DIR}\n`);
process.stdout.write(`web-build-key=${await currentWebBuildKey()}\n`);
