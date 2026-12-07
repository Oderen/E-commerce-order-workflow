#!/usr/bin/env bash
# PostToolUse hook (Write|Edit): format the touched file with Prettier, then lint it with oxlint.
#
# Prettier fixes are applied in place and silently. Lint findings are NOT auto-fixed and do not
# block the turn — they are fed back to Claude as additionalContext so they can be addressed in
# the same turn. Files outside backend/ and frontend/, and unsupported extensions, are skipped.

set -uo pipefail

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$(pwd)}"

payload="$(cat)"
file="$(printf '%s' "$payload" | jq -r '.tool_response.filePath // .tool_input.file_path // empty')"
[ -n "$file" ] || exit 0
[ -f "$file" ] || exit 0

# Absolute path, so the backend/frontend prefix match below is reliable.
case "$file" in
  /*) abs="$file" ;;
  *) abs="$PROJECT_DIR/$file" ;;
esac

rel="${abs#"$PROJECT_DIR"/}"

# Never touch dependencies or build output.
case "$rel" in
  *node_modules/* | *dist/* | *build/* | *coverage/*) exit 0 ;;
esac

# Pick the workspace that owns the file; anything else (root configs, docs) is out of scope.
case "$rel" in
  backend/*) workspace="$PROJECT_DIR/backend" ;;
  frontend/*) workspace="$PROJECT_DIR/frontend" ;;
  *) exit 0 ;;
esac

case "$abs" in
  *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs | *.json | *.css | *.html | *.md) ;;
  *) exit 0 ;;
esac

cd "$workspace" || exit 0

# --no-install: if a workspace has no local prettier/oxlint, skip rather than fetch from the network.
npx --no-install prettier --write --ignore-unknown "$abs" >/dev/null 2>&1

lint_out=""
lint_status=0
case "$abs" in
  *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs)
    lint_out="$(npx --no-install oxlint --format=default "$abs" 2>&1)" || lint_status=$?
    ;;
esac

# Surface findings only. oxlint always prints a "Found N warnings and M errors." summary, so match a
# non-zero count rather than the words themselves; a clean run must stay silent. A non-zero exit with
# no parseable summary means oxlint itself failed — worth reporting too.
if [ -n "$lint_out" ] &&
  { printf '%s' "$lint_out" | grep -qE 'Found ([1-9][0-9]*) warning|and ([1-9][0-9]*) error' ||
    { [ "$lint_status" -ne 0 ] && ! printf '%s' "$lint_out" | grep -q 'Found 0 warnings and 0 errors'; }; }; then
  jq -n --arg out "$lint_out" --arg f "$rel" '{
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: ("oxlint findings for " + $f + " (Prettier already applied):\n" + $out)
    }
  }'
fi

exit 0
