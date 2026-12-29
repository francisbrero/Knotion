# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The shared instructions for every coding agent live in AGENTS.md:

@AGENTS.md

## Bash commands in a worktree

<!-- Keep as is: not a placeholder. The same rule is in the hg plugin's
flows/shared.md, and the plugin's tests keep the copies in step. -->

Claude Code refuses a Bash command in a worktree session when it can't
verify the command stays inside the worktree ("too complex to verify
that it stays inside the worktree. Refusing to run it").
Each refusal costs a turn and a rewrite; HG's weekly reviews counted about
300 a week. Write commands it can verify, even when they are longer:

- **One command per Bash call.** No chains with `&&`, `||` or `;`,
  no loops.
  Independent commands go in parallel calls.
- **No `cd`.** Use `git -C <absolute path>` and absolute paths.
- **No heredocs.** Write the script or text to a file with the Write
  tool, then run or pass the file
  (`python3 <path>`, `gh pr create --body-file <path>`).
- **Literal scratch paths.** Paste the expanded absolute path, never
  `"$CLAUDE_JOB_DIR"/…` or another variable-built path
  in a command.

A shorter command that gets refused costs more than two that run.
