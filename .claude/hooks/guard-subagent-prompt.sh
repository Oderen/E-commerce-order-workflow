#!/usr/bin/env bash
# PreToolUse(Agent/Task) guard: subagents do not inherit CLAUDE.md, so every spawn prompt
# must restate the secrets ban. This denies spawns whose prompt doesn't mention it.
#
# stdin: PreToolUse hook JSON. Denies by printing permissionDecision=deny; otherwise silent.
set -uo pipefail

payload=$(cat)
prompt=$(printf '%s' "$payload" | jq -r '.tool_input.prompt // ""' 2>/dev/null) || exit 0
[ -z "$prompt" ] && exit 0

if printf '%s' "$prompt" | grep -Eqi '\.env|secret|credential'; then
  exit 0
fi

jq -n --arg r "Blocked by .claude/hooks/guard-subagent-prompt.sh: subagents do not inherit CLAUDE.md, so hard rules must be restated in the spawn prompt. Re-send this Agent call with the file-access ban included, e.g.: \"Never read .env/.env.*, *.log, or anything under node_modules/ or dist/ — with Read or with Bash. If you need something from one of those, report it and stop.\"" '{
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: $r
  }
}'
exit 0
