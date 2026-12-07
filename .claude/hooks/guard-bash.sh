#!/usr/bin/env bash
# PreToolUse(Bash) guard.
#
# permissions.deny in .claude/settings.json covers the Read tool and `cat .env*`, but a shell
# has many other ways to reach the same bytes (sed, awk, head, tail, grep, source, tar, ...).
# This hook enforces the CLAUDE.md "File Access" rule mechanically, for the main thread and
# for every subagent, instead of relying on the model to remember it.
#
# stdin: PreToolUse hook JSON. Denies by printing permissionDecision=deny; otherwise silent.
set -uo pipefail

cmd=$(jq -r '.tool_input.command // ""' 2>/dev/null) || exit 0
[ -z "$cmd" ] && exit 0

deny() {
  jq -n --arg r "$1" '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: $r
    }
  }'
  exit 0
}

# Documented templates stay readable; blank them out before matching.
probe=${cmd//.env.example/}
probe=${probe//.env.sample/}
probe=${probe//.env.template/}

# Commands that can surface file contents (or ship them somewhere).
readers='(cat|bat|tac|less|more|head|tail|sed|awk|grep|egrep|fgrep|rg|ag|nl|cut|paste|strings|xxd|od|base64|cp|mv|tar|zip|jq|source|dotenv|printenv)'
# Secrets: blanket deny, read or write.
secrets='(\.env|\.envrc|\.npmrc|\.netrc|id_[rde]sa|\.pem|credentials)'
# Build output / dependencies / logs: deny only when something is reading them.
opaque='(node_modules/|/dist/|^dist/|[[:alnum:]_.-]+\.log)'

bound='(^|[^[:alnum:]_.@/-])'

if printf '%s' "$probe" | grep -Eq "${bound}[^[:space:]]*${secrets}"; then
  deny "Blocked by .claude/hooks/guard-bash.sh: this command references a secrets file (.env, .npmrc, credentials, keys). CLAUDE.md forbids reading these with any tool, including Bash. If you need a value from it, say so and stop."
fi

if printf '%s' "$probe" | grep -Eq "${bound}${readers}([[:space:]]|$)" \
  && printf '%s' "$probe" | grep -Eq "$opaque"; then
  deny "Blocked by .claude/hooks/guard-bash.sh: reading logs, node_modules/, or dist/ is off-limits per CLAUDE.md. Use the source files or a package manifest instead."
fi

# git push / npm publish, worded around the permission globs (e.g. `git -C . push`).
if printf '%s' "$probe" | grep -Eq "${bound}git([[:space:]]+-[^[:space:]]+([[:space:]]+[^[:space:]]+)?)*[[:space:]]+push([[:space:]]|$)"; then
  deny "Blocked by .claude/hooks/guard-bash.sh: pushing is never automatic in this repo. Ask the user to run it."
fi
if printf '%s' "$probe" | grep -Eq "${bound}npm([[:space:]]+(exec|run))?[[:space:]]+publish([[:space:]]|$)"; then
  deny "Blocked by .claude/hooks/guard-bash.sh: publishing is never automatic in this repo."
fi

exit 0
