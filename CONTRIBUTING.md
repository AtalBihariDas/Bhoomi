# Contributing to Bhoomi

Coordinate phase ownership with the team before changing shared components or migrations. Start from the latest main branch.

```sh
git fetch origin
git switch -c feature/<short-name> origin/main
```

Run the checks documented in README.md. Review `git diff --cached` before committing, and keep credentials and generated files out of Git. Push the branch and open a pull request against main. Describe the behavior, verification, configuration, and any migration effects in the pull request. Resolve overlapping changes with the teammates involved.

## Review and handoff

- Start from the latest `main`. Use one feature branch per phase, and keep the branch focused on the intended work.
- Push each verified milestone. When work stops mid-phase, push a checkpoint and keep its PR in draft with the current checks, remaining steps and blockers.
- Run the unit and production checks in the README. For UI workflows, run the local Chromium suite and describe the hosted checks that still need a test account.
- Record implementation and verification in `PROJECT_PROGRESS.md`, `TASKS.md`, and `CHANGELOG.md`. Confirm the pushed revision with `git rev-parse HEAD` and `git ls-remote origin refs/heads/YOUR_BRANCH`.
- Use the team Supabase publishable settings in your own ignored `.env.local`. Request teammate access separately for Supabase administration or Google OAuth testing. Keep database passwords, provider secrets, and backups outside Git.
