# Branded id types

Wellkin does not use branded (nominal) TypeScript types for ids such as content owner ids, keys or version ids. Ids travel as `string` and are checked where they enter the system.

## Why this is out of scope

A branded `OwnerId` would stop a key, version id or other string from being passed where a content owner is expected. The cost is high and the benefit is small:

- Owner ids appear in about 40 signatures across the content module's server and web code. Each one would change, along with the route params and API input that parse them.
- The server already checks owner ids where they come in: `assertOwner` rejects any owner that is not a registered module or core. A wrong string fails loudly at that check instead of corrupting data.
- No known bug has come from mixing up these strings.
- The codebase has no branded types anywhere. Adding the first one would set a pattern that needs a rule in `CODING_STANDARDS.md` covering which ids get a brand and where they are parsed. A single module is not enough reason to start that.

If mixed-up ids start causing real bugs, reconsider this as a codebase-wide standard for ids, not one module at a time.

## Prior requests

- #122: "Low priority: give content owner ids their own type"
