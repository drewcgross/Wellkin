# Baseline

Every row the audit gives a status. **Present** means the criterion below holds, not merely that the file exists. A row is **N/A** only under the condition its row names.

Roles name a job, never a tool. Pick the tool at scaffold time from the stack: the ecosystem's most common, maintained choice, with fewer tools winning (one tool that formats and lints beats two). Where the ecosystem has no standard (a task runner, say), pick a widely used one and record why in the ADR. In an existing repo, note overlapping tools in the proposal column; they are not a status.

## Docs

| Role | Present when |
| --- | --- |
| `README.md` | Says what the project is and how to install, run, and check it, in commands that work. |
| `AGENTS.md` | Names the `check` command as the gate to pass before a change is complete, and has one pointer line each to `CODING_STANDARDS.md`, `GLOSSARY.md`, and `docs/adr/`. |
| `CLAUDE.md` | Resolves to `AGENTS.md`: the single line `@AGENTS.md`, or a symlink. |
| `CODING_STANDARDS.md` | Holds the applicable sections of `standards/`. See **Coding standards** below. |
| `GLOSSARY.md` | Exists in the `domain-modeling` skill's format, even if it holds only the project's first terms. |
| `docs/adr/` | Exists in the `domain-modeling` skill's format. Tool choices that are hard to reverse or surprising go in the next-numbered ADR; skip it when there are none. |
| `docs/agents/` | Exists and holds `issue-tracker.md`. Written by the user-invoked `/setup-matt-pocock-skills`: list it as a next step for the user, never write it yourself. |

## Hygiene

| Role | Present when |
| --- | --- |
| `.gitignore` | Covers the stack's build output, dependency folders, caches, `.env*` files (keeping any `.env.example`), and editor swap files. |
| `.gitattributes` | Sets `* text=auto eol=lf`, so every file checks out with the line ending the formatter expects, on every OS. |
| `.editorconfig` | Sets charset, `end_of_line = lf`, final newline, trimmed whitespace, and the indent the formatter uses. |
| Lockfile | Committed, and resolves on every platform that installs it (developer machines and CI). N/A when the stack has no dependency manager. |
| Runtime pin | The language and runtime version are pinned in the ecosystem's file (`.nvmrc`, `.python-version`, `rust-toolchain.toml`, `go.mod`, …): the version the repo already requires, else the current stable release. |

## Quality gates

| Role | Present when |
| --- | --- |
| Formatter | Configured, and a check mode fails on unformatted files. |
| Linter | Configured with errors, not warnings, for the rules that matter, and fails on a violation. |
| Type checker | Runs in strict mode and fails on a type error. N/A for a language without a static type checker. |
| Test runner | Runs, and at least one real test passes. |
| Boundary check | Fails when a module is reached other than through its public interface (see the `codebase-design` skill), using the language's own privacy convention for "internal". Present when it covers the repo's modules; name any code it leaves out. N/A when no tool for the language can express it. |
| File-size check | Fails on any given file over 5,000 tokens (bytes / 4). Absent: copy `check-file-tokens.sh` to `scripts/`. |
| `check` command | One command in the repo's task runner runs every gate above except the file-size check, over the whole project, and fails if any fails. |

The file-size check never scans the whole repo, so existing debt blocks only the commit that touches it.

## Automation

| Role | Present when |
| --- | --- |
| Pre-commit hook | Runs at least the format check, lint, type check, and file-size check, in parallel. Others are welcome while the hook stays under a few seconds, so use the tools' incremental caches. Gates that accept files get the staged files; the rest run on the whole project. |
| CI | Runs `check` on every push and pull request, plus the file-size check on the files the push or pull request changed. Provider from `git remote -v` (GitHub → Actions, GitLab → GitLab CI); ask when there is no remote. |

The hook:

- **Manager**: the ecosystem's hook manager when it runs checks in parallel, else one that does (lefthook), else a committed `.githooks/pre-commit` plus `git config core.hooksPath .githooks`.
- **Settings**: tool settings live in the tools' config files, never in the hook, so the hook and `check` judge a file identically. Hook globs cover everything `check` formats, Markdown included when the formatter reads code fences.
- **Shell**: it works from a fresh shell, with no activated environment. Call tools through the package manager's runner or by explicit path. On Windows, git runs hooks through Git for Windows' `sh`, so shell scripts work there.

## Structure

No fixed folders. Follow the ecosystem's top-level layout, organise code into deep modules with tests beside them, and use the `codebase-design` skill's vocabulary when proposing a layout. An empty repo gets one tiny module, its entry point, and one test, so every gate has something to run on.

## Coding standards

`standards/core.md` always applies. The other files apply on a condition:

| File | Include when |
| --- | --- |
| `standards/security.md` | The repo identifies users (real auth or development user switching), holds user data, or handles secrets. |
| `standards/persistence.md` | The repo owns a database. |
| `standards/frontend.md` | The repo has a user interface. |

Rules marked **default** are opinionated: the user may drop any of them. Each rule becomes heading → example in the repo's language → why. Examples are formatter input: run `check` after writing them.

Write the result as one `CODING_STANDARDS.md`. If it would go over the file-size limit, move whole sections into `docs/coding-standards/<section>.md` and leave a one-line pointer per section in `CODING_STANDARDS.md`.

**Retrofit**: an existing standards file is the authority. Compare it to the template rule by rule:

- **Covered**: a rule the file already states, even in another format. Note it when the existing rule is narrower than the template's.
- **Gaps**: template rules the file lacks. Each one is a proposal the user can drop.
- **Conflicts**: an existing rule, or its example, that contradicts a template rule. Report them only.

Append approved gaps in the template's format. Leave every existing rule word for word.
