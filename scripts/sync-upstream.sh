#!/usr/bin/env bash
set -euo pipefail

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Refusing to sync with a dirty worktree." >&2
  exit 1
fi

git remote get-url upstream >/dev/null 2>&1 || \
  git remote add upstream https://github.com/mindfold-ai/Trellis.git
git fetch upstream --tags

base_ref="${1:-upstream/main}"
sync_branch="codex/sync-upstream-$(date +%Y%m%d)"
git switch -c "$sync_branch"
git merge --no-commit --no-ff "$base_ref" || {
  echo "Resolve conflicts, run the full quality gate, then commit the merge." >&2
  exit 1
}

echo "Upstream merged without conflicts but is not committed."
echo "Review slc branding, PRD Grill, Visual Companion, marketplace defaults, versions, and migrations before committing."
