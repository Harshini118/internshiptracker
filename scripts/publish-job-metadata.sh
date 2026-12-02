#!/usr/bin/env bash
# Publish only the public scanner outputs. Never force-push or stage account data.
set -euo pipefail
git config user.name 'nextoffer-job-bot'
git config user.email 'github-actions[bot]@users.noreply.github.com'
git add -- jobs/feed.json jobs/notification-status.json
if git diff --cached --quiet; then
  exit 0
fi
git commit -m "${1:-chore: refresh public internship metadata and alert health}"
for attempt in 1 2 3; do
  if git push origin HEAD:refs/heads/main; then
    exit 0
  fi
  # A queued dispatch or another publisher can advance main during this run.
  # The only local edits are the two generated metadata files. Preserve other
  # main changes; on a metadata conflict replay this run's generated snapshot.
  git fetch origin main
  git rebase -X theirs origin/main
done
printf '%s\n' 'Public metadata could not be published after three attempts.' >&2
exit 1
