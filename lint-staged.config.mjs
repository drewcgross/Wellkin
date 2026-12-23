// Pre-commit gates. lint-staged runs each glob concurrently; tool settings live in the tools'
// own config files, so the hook and `pnpm check` judge a file identically.
export default {
  "*.{ts,tsx,js,mjs,cjs,json,jsonc,css}": "biome check --no-errors-on-unmatched",
  "*.{ts,tsx,js,mjs,cjs}": "oxlint --type-aware --deny-warnings --no-error-on-unmatched-pattern",
  "*.{ts,tsx,mts,cts}": () => "tsc -p tsconfig.json",
  "**/*.{ts,tsx}": "vitest related --run --project unit --passWithNoTests",
  "*.{ts,tsx,js,mjs,cjs,css,html,mdx}": "node scripts/check-theme-values.ts",
  "*.{ts,tsx,mts,cts,js,mjs,cjs,sql,json,jsonc,css,html,md,mdx,yml,yaml,sh}":
    "node scripts/check-references.ts",
  "**/migrations/**": () => "node scripts/check-migrations.ts",
  "*": "sh scripts/check-file-tokens.sh",
};
