#!/usr/bin/env bash
# Publish only the exact, tested commit from a trusted main workflow.
# Never use --admin, force push, or bypass required repository checks.
set -euo pipefail
: "${GH_TOKEN:?GitHub token required}"
: "${GITHUB_REPOSITORY:?Repository required}"
base="$1"
pr="$2"
head="$3"
[[ "$base" =~ ^[0-9a-f]{40}$ && "$head" =~ ^[0-9a-f]{40}$ && "$pr" =~ ^[0-9]+$ ]]
shift 3
test "$#" -gt 0
git fetch --no-tags origin main
test "$(git rev-parse FETCH_HEAD)" = "$base"
test "$(git rev-parse HEAD)" = "$head"
test "$(git rev-parse HEAD^)" = "$base"
test -z "$(git status --porcelain --untracked-files=no)"
expected="$(printf '%s\n' "$@" | sort)"
actual="$(git diff --name-only "$base" "$head" | sort)"
test "$actual" = "$expected"
gh pr view "$pr" --repo "$GITHUB_REPOSITORY" --json headRefOid,baseRefName,state,isDraft --jq '.headRefOid + " " + .baseRefName + " " + .state + " " + (.isDraft|tostring)' | grep -Fx "$head main OPEN false"
# GitHub enforces branch rules; reject instead of bypassing.
gh pr merge "$pr" --repo "$GITHUB_REPOSITORY" --merge --match-head-commit "$head"
test "$(gh pr view "$pr" --repo "$GITHUB_REPOSITORY" --json state --jq .state)" = MERGED
echo "PR #$pr fusionada automáticamente tras QA. Verificar despliegue Vercel por separado." >> "$GITHUB_STEP_SUMMARY"
