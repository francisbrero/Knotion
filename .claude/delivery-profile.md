# Delivery profile

## Repo

<!-- "onboarded with" is written by /hg:onboard every time it runs: hg and
the plugin version (hg <x.y.z>) this profile was last brought up to date
with. Leave it to /hg:onboard rather than editing it. -->

| Key | Value |
|---|---|
| name | Knotion |
| GitHub repo | francisbrero/Knotion |
| base branch | master |
| dev docs dir | docs/dev/active |
| dev docs archive | docs/dev/completed |
| onboarded with | hg 0.34.0 |

## Commands

<!-- Each command runs from the repo root. "check" is the fast local check
run after every significant change; "test" is the full test command.
"setup" (optional) runs once, from the root of each worktree /hg:fix-issue
creates, before any other command: what a fresh checkout needs that git
doesn't carry (dependencies, generated files).
"pre-PR gate" runs before every `git push` and `gh pr create` (the plugin's
pre-PR gate hook) and blocks them when it fails: make it the checks CI would
fail the PR on, fast enough to run on every push (it has 840s).
"size" (optional) is the repo's own PR-size classifier: it measures the
branch against $HG_SIZE_BASE (origin/<base>) and prints, as its last line,
"<prod lines> <prod files>", two whole numbers (at most 9 digits each)
separated by one space, counting only production files. Those figures
replace the raw git diff --numstat ones in the PR size table
(scripts/pr-size.sh); output that breaks this falls back to numstat with a
note. Without the row, the session classifies the numstat output. -->

| Purpose | Command |
|---|---|
| setup | pnpm install --frozen-lockfile |
| check | SKIP_ENV_VALIDATION=1 pnpm check |
| test | DATABASE_URL=postgresql://ci:ci@localhost:5432/ci DATABASE_URL_UNPOOLED=postgresql://ci:ci@localhost:5432/ci PUSHER_APP_ID=ci PUSHER_KEY=ci PUSHER_SECRET=ci NEXT_PUBLIC_PUSHER_KEY=ci pnpm build |
| pre-PR gate | SKIP_ENV_VALIDATION=1 pnpm check |

## Testing

<!-- Optional rows that keep a test's cost in view (runbooks/testing.md →
Patterns that cost more than they guard). "architecture rules" is where
repo-wide rule tests live (one case per rule, sharing one cached parse):
a plan puts a new repo-wide rule there, and the review brief lists any
source scanner (ast.parse, inspect.getsource, read_text of source) added
to a test elsewhere. "test time budget" is the seconds a new test may take
before the build records its reason. "golden fixtures" is where golden
files live, comma-separated, then "update:" and the command that
regenerates them; the review brief counts golden files a change touches.
For every row, none says this repo deliberately has no such thing; an
absent row says nobody has stated it yet, which /hg:onboard asks about. -->

| Key | Value |
|---|---|
| architecture rules | none |
| test time budget | 2 |
| golden fixtures | none |

## Required CI checks

<!-- The check names GitHub shows on a PR that must be green before the
workflow reports done. At least one row. -->

| Check | What it runs |
|---|---|
| build | .github/workflows/ci.yml: pnpm check, pnpm build, pnpm extension:build on Node 20 |

## Docs

<!-- Comma-separate several paths. "ignore paths" lists generated or
vendored paths reviewers must not crawl (optional). -->

| Key | Value |
|---|---|
| guidelines | AGENTS.md, CLAUDE.md, README.md |
| architecture docs | AGENTS.md, prd.md, deployment.md |

## Tracker

<!-- The Jira transitions a Story moves through are per board, not per
repo: they live in the workspace's jira-profile.md, "## Jira workflow". -->

| Key | Value |
|---|---|
| tracker | GitHub |

## Review

<!-- "findings log" (optional) is the repo-relative path of an append-only
log with one line per review finding and its category, e.g.
.claude/review-findings.log. Count it by category once a month and turn a
repeated one into a lint rule (flows/shared.md, Findings log). Add
"<path> merge=union" to .gitattributes so two branches' lines never
conflict. -->

<!-- Optional. Without a "reviewer model" row the reviewers run Codex on the
model the plugin pins (scripts/codex-model.sh), which moves with plugin
releases. "none" always uses the in-model reviewer (code that must not go
to Codex); a model id overrides the plugin's for this repo only.
"exempt paths" (optional) is comma-separated shell `case` globs ("*" also
matches "/"). When every commit after the code review converged touches only
these paths, on both sides of any rename or copy, /hg:fix-issue skips the
post-PR review. List only files no reviewer needs to see again: a changelog,
prose docs, a findings log. -->

| Key | Value |
|---|---|

## Risk paths

<!-- Paths whose changes need a named release approver (billing, ledger,
auth, public schemas). When a PR's diff touches one, /hg:create-pr adds a
"## Risk paths" section naming the files and these approvers. Globs are
shell `case` patterns matched against repo-relative paths, and "*" also
matches "/" (so "src/billing/*" covers every file below src/billing/).
Approvers are comma-separated names or GitHub handles. If nothing in this
repo needs a named approver, keep exactly one row: "| none | none |". -->

| Path glob | Approvers |
|---|---|
| none | none |

## Rollback

<!-- How a change in this repo is rolled back. /hg:create-pr quotes it in
every PR's "## Rollback" section unless the change needs something more
specific. -->

| Key | Value |
|---|---|
| default | revert the merge commit on master; Vercel redeploys master |

## Environment

| Key | Value |
|---|---|
| staging verify | none |
| staging identity | none |

## Release

| Key | Value |
|---|---|
| release trigger | none |
| staging serving check | none |
| prod serving check | none |

## Access

<!-- Optional section. The access this repo's evidence needs (its tests, its
recipe, its verification), so a missing login or variable is found before the
work starts. scripts/access-check.sh reads it (profile.sh optrows Access) and
derives one check per row. Every row is optional; delete the ones you don't
need. An empty table (the header and separator only) says this repo's evidence
needs no access; an absent section says nobody has stated it yet, which
/hg:onboard asks about.
Values are NAMES, never a secret: no op:// path, no NAME=value, no token. The
error for a bad value names the row and does not repeat the value.
- aws: comma-separated "<kind>: <profile>" entries (kind e.g. deploy, ecr,
  kms), each optionally followed by (<12-digit account>), plus at most one
  "session: <sso-session>". At least one profile entry, each kind once.
  Declare AWS access here to get the probe-first check and the headless
  hand-off; the "credentials probe" row under "## Environment" stays opaque and
  only reports pass or fail.
- variables: comma-separated environment variable NAMES (upper case, digits
  and _), e.g. DB_PASSWORD, API_KEY.
- docker: yes or no, optionally followed by (registries). It is what the
  plugin checks; "docker engine" under "## Environment" is for the workspace
  scheduler.
- npm: exactly yes or no (whether NPM_TOKEN is needed).
- launchdarkly: no, or "<environment>: <NAME>" (the SDK key variable).
- network: comma-separated host:port endpoints, port 1 to 65535.
No empty entry in a comma list (no "A,,B", no trailing comma). -->

| Key | Value |
|---|---|
