---
name: the-perfect-codebase
description: Audit a repo against the baseline every codebase starts with (docs, hygiene, quality gates, pre-commit hook, CI, coding standards), then scaffold the gaps. Works on new and existing repos, in any stack. User-invoked.
disable-model-invocation: true
---

# The perfect codebase

Bring a repo up to the **baseline**: the docs, hygiene files, quality gates, and automation every codebase should start with, so humans and agents get the same fast feedback from the first commit. The baseline names **roles**, never tools: you extrapolate the tool for each role from the repo's stack.

[`BASELINE.md`](BASELINE.md) is the inventory: every role, what **present** means for it, and when it is N/A. Read it before step 1.

The repo may be empty, or years old. Either way, **existing files are the authority**: a change to one happens only through an approved row that shows the exact edit, and never replaces the file wholesale.

If the user asked for an **audit only**, run steps 1 and 2, make the debt offer as text, and stop. Write nothing in the repo, and run only commands that write nothing outside tool caches. Judge a criterion you cannot run from its config, and mark it **unverified**.

## Steps

### 1. Explore

Find out, by looking rather than asking:

- **Stack**: languages, manifest and lockfiles, package manager, runtime pins, existing task runner. Outside audit-only, install the dependencies so the gates can run.
- **Shape**: whether the repo identifies users or handles secrets, owns a database, or has a UI. These decide which `standards/` files apply.
- **Remote**: `git remote -v`, for the CI provider.
- **What exists**: every file and config a `BASELINE.md` row names, including hooks (`.husky/`, `.githooks/`, `core.hooksPath`, `.pre-commit-config.yaml`, `lefthook.yml`) and CI workflows.
- **Generated files**: lockfiles, migration snapshots, build output, anything a tool writes. They are exempt from the file-size check.
- **Oversized files**: `git ls-files -z | xargs -0 sh <this skill>/check-file-tokens.sh`, minus the generated files. Each hit is **debt**.

Ask the user only what the repo cannot tell you. For an empty repo that is the language, the kind of project (library, CLI, service, web app), and whether it will identify users, own a database, or have a UI.

To check whether a tool is viable before proposing it (wheels for the pinned version, a flag's behaviour), probe in a temporary directory outside the repo.

**Done when:** every `BASELINE.md` row and every `standards/` rule can be given a status.

### 2. Audit

Show one table, a row per baseline role:

| Role | Status | Proposal |
| --- | --- | --- |
| Formatter | missing | `<tool>`: config file, `format:check` in `check` |

Status is **present**, **partial** (say what falls short of the criterion), **missing**, or **N/A** (say why). A proposal names the tool you chose and every file it creates or changes; for an existing file, show the exact edit. Then show:

- **Coding standards**: per applicable `standards/` file, the rule headings to add, with each **default** rule called out. In a repo that already has standards, show the covered, gaps, and conflicts lists from `BASELINE.md` instead.
- **Debt**: the oversized files, with an offer to file one issue per file in the repo's issue tracker.

**Done when:** every row has a status, and every row that is not present has a proposal.

### 3. Confirm

Ask once for the whole batch. The user approves it, or names rows, rules, and debt issues to drop. Write nothing before the answer.

**Done when:** the user has approved a set of rows.

### 4. Scaffold

Build the approved rows in this order, so each step can lean on the last:

1. **Hygiene** files.
2. **Project skeleton** for an empty repo: the manifest, then the tiny module and test from `BASELINE.md` **Structure**, then install it so the tools can find it.
3. **Quality gates**, each runnable on its own. Copy `check-file-tokens.sh` to `scripts/` when the role is missing, and add the repo's generated files to its `IGNORED` list.
4. The **`check` command**, running every gate it covers.
5. The **pre-commit hook** and **CI**.
6. **Docs**: `CODING_STANDARDS.md` from the approved rules, examples rewritten in the repo's language. For `GLOSSARY.md` and `docs/adr/`, call the Skill tool with "domain-modeling". For `AGENTS.md`, call the Skill tool with "writing-for-agents". Write `README.md` last, so its commands are the real ones.
7. File the approved debt issues.

Install each tool with the repo's package manager and commit its lockfile changes.

**Done when:** every approved row is built, and `check` and the hook both pass on the whole repo.

### 5. Prove the gates bite

A gate that never fails is worthless. For each gate built or already present, introduce one violation that trips that gate, watch it go **red**, then revert it and watch it go **green**:

| Gate | Violation | Red through |
| --- | --- | --- |
| Formatter | Misformat a line. | a `git commit` attempt |
| Linter | Add a rule violation. | a `git commit` attempt |
| Type checker | Assign a value of the wrong type. | a `git commit` attempt |
| File-size check | Stage a new text file over the limit. | a `git commit` attempt |
| Test runner | Break an assertion. | `check` |
| Boundary check | Import a module's internal file from outside it. | `check`, or the hook if it runs there |

Green is the same gate passing after the revert: `check`, or the hook manager's run-on-all-files command. CI cannot be proven locally: say it will run on the first push.

**Done when:** every applicable gate has been seen red, then green, and the working tree holds no leftover violation.

### 6. Report

Tell the user:

- What was built, as the audit table with final statuses.
- The ADR's tool choices, one line each, if one was written.
- Next steps: run `/setup-matt-pocock-skills` to record the issue tracker in `docs/agents/`. Link any debt issues filed.
