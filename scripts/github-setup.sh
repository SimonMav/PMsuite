#!/usr/bin/env bash
# Sets the security options of the GitHub repository once it exists and is public.
# Usage: scripts/github-setup.sh OWNER/REPO      (needs the GitHub CLI, signed in as the owner)
# Safe to run again: every call sets a state, none toggles.
set -euo pipefail
repo="${1:?usage: scripts/github-setup.sh OWNER/REPO}"
step() {
  printf '%-58s' "$1"; shift
  local out; if out=$("$@" 2>&1); then echo ok; else echo "NOT SET  $(printf '%s' "$out" | grep -o '"message":"[^"]*"' | head -1 | cut -d'"' -f4 | cut -c1-70)"; fi
}

# Secrets pushed by mistake are refused before they reach the repository.
step "secret scanning and push protection" gh api -X PATCH "repos/$repo" --input - <<'JSON'
{ "security_and_analysis": { "secret_scanning": { "status": "enabled" }, "secret_scanning_push_protection": { "status": "enabled" } } }
JSON
# Known vulnerabilities in the pinned libraries (test/package.json) raise an alert and a pull request.
step "Dependabot alerts" gh api -X PUT "repos/$repo/vulnerability-alerts"
step "Dependabot security updates" gh api -X PUT "repos/$repo/automated-security-fixes"
# Finders can report a vulnerability without opening a public issue (see SECURITY.md).
step "private vulnerability reporting" gh api -X PUT "repos/$repo/private-vulnerability-reporting"
# GitHub's code scanning for the JavaScript in this repository, with its default settings.
step "code scanning (CodeQL default setup)" gh api -X PATCH "repos/$repo/code-scanning/default-setup" -f state=configured
# Only actions made by GitHub may run, and each must be pinned to a commit (as .github/workflows/ci.yml does).
step "actions: GitHub's own only, pinned to a commit" gh api -X PUT "repos/$repo/actions/permissions" -F enabled=true -f allowed_actions=selected -F sha_pinning_required=true
step "actions: no third-party actions" gh api -X PUT "repos/$repo/actions/permissions/selected-actions" -F github_owned_allowed=true -F verified_allowed=false
# Workflows get a read-only token and cannot approve pull requests.
step "workflow token read-only" gh api -X PUT "repos/$repo/actions/permissions/workflow" -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
# A workflow run for a pull request from someone outside waits for the owner's approval.
step "approval for outside contributors' workflow runs" gh api -X PUT "repos/$repo/actions/permissions/fork-pr-contributor-approval" -f approval_policy=all_external_contributors
# main cannot be deleted or rewritten. Pushing to it stays possible for the owner.
if gh api "repos/$repo/rulesets" -q '.[].name' 2>/dev/null | grep -qx "protect main"; then printf '%-58s%s\n' "ruleset: protect main" "already there"; else
step "ruleset: protect main" gh api -X POST "repos/$repo/rulesets" --input - <<'JSON'
{ "name": "protect main", "target": "branch", "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [ { "type": "deletion" }, { "type": "non_fast_forward" } ] }
JSON
fi
# Nothing to edit that is not in the repository; merged branches are removed.
step "no wiki, no projects, branches deleted after merge" gh api -X PATCH "repos/$repo" -F has_wiki=false -F has_projects=false -F delete_branch_on_merge=true
echo
echo "Check the result under https://github.com/$repo/settings/security_analysis"
