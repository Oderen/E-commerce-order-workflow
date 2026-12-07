# Subagent Pipeline

Feature work in this repo goes through three custom subagents (`.claude/agents/architector.md`,
`coder.md`, `reviewer.md`), each restricted to a single responsibility:

1. **architector** (opus) — designs the feature/architecture. Read-only tools; never writes or edits code.
2. **coder** (sonnet) — implements exactly what the architector designed. Write/edit tools; never reviews
   or critiques code, including its own.
3. **reviewer** (sonnet) — reviews the coder's changes for correctness, security, and quality. Read-only
   tools (no `Edit`/`Write` at all); never implements fixes.

Default flow: **architector → user validates → coder → user validates → reviewer → user validates.**
Stop after each stage and wait for explicit user approval before moving to the next one — do not chain
all three automatically.

This pipeline is the default for non-trivial feature work, not an absolute rule: if the user explicitly
asks to skip a stage, skip the user-validation checkpoint, run a stage directly instead of delegating to
its subagent, or otherwise deviate from this flow, follow that explicit instruction instead.
