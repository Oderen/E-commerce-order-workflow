#!/usr/bin/env bash
# Stop hook: refuse to end a turn that changed source files without a CHANGELOG.md entry.
#
# This is a standing project convention (English, Keep a Changelog format). It only ever
# fails by being forgotten, which is exactly what a hook is for.
#
# Also rejects non-English entries: any Cyrillic in the lines *added* to CHANGELOG.md this
# turn. Only added lines are inspected, so pre-existing Ukrainian history never blocks.
#
# stdin: Stop hook JSON. `stop_hook_active` is honored so a block can't loop forever.
set -uo pipefail

payload=$(cat)
[ "$(printf '%s' "$payload" | jq -r '.stop_hook_active // false' 2>/dev/null)" = "true" ] && exit 0

cd "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || exit 0

# Dormant until the first commit: with no HEAD there is no baseline, so the entire initial
# scaffold would read as "changed" and block every turn.
git rev-parse --verify -q HEAD >/dev/null 2>&1 || exit 0

# -uall expands untracked directories; without it a brand-new frontend/ reports as one entry
# with no file extension and nothing matches.
status=$(git status --porcelain -uall 2>/dev/null) || exit 0
[ -z "$status" ] && exit 0

paths=$(printf '%s\n' "$status" | cut -c4- | sed 's/.* -> //')

# Source changes that warrant an entry: app code and config, not docs/tooling/scratch.
changed=$(printf '%s\n' "$paths" \
  | grep -Ev '^(docs/|\.claude/|CHANGELOG\.md$|task\.md$|CLAUDE\.md$|\.gitignore$|claude\.Dockerfile$|init-firewall\.sh$)' \
  | grep -E '\.(ts|tsx|js|jsx|mjs|cjs|css|scss|html|sql|prisma|json|ya?ml|Dockerfile|sh)$|Dockerfile' \
  || true)
[ -z "$changed" ] && exit 0

if printf '%s\n' "$paths" | grep -qx 'CHANGELOG.md'; then
  # The entry exists — now check it is in English. Only lines added on top of HEAD are
  # considered, so the file's older Ukrainian entries don't trip the guard forever.
  if git ls-files --error-unmatch CHANGELOG.md >/dev/null 2>&1; then
    added=$(git diff HEAD -- CHANGELOG.md 2>/dev/null | grep '^+' | grep -v '^+++' || true)
  else
    added=$(cat CHANGELOG.md 2>/dev/null || true)
  fi

  # Cyrillic U+0400–U+04FF. Needs grep -P; exit status 2 (no PCRE support) is treated as
  # "cannot check" and lets the turn through rather than blocking on a tooling gap.
  printf '%s\n' "$added" | grep -qP '[\x{0400}-\x{04FF}]'
  if [ $? -eq 0 ]; then
    reason="The new CHANGELOG.md entry contains Cyrillic text. This project's changelog convention is English (Keep a Changelog format) — rewrite the Unreleased entry in English before finishing."
    jq -n --arg r "$reason" '{decision: "block", reason: $r}'
  fi
  exit 0
fi

note="Source files changed but CHANGELOG.md was not touched: $(printf '%s' "$changed" | tr '\n' ' ')"
if [ -f CHANGELOG.md ]; then
  reason="$note — add an entry under Unreleased (English, Keep a Changelog format) before finishing."
else
  reason="$note — CHANGELOG.md does not exist yet. Create it in Keep a Changelog format (English) with an Unreleased section covering these changes before finishing."
fi

jq -n --arg r "$reason" '{decision: "block", reason: $r}'
exit 0
