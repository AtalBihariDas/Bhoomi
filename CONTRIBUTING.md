# Contributing to Bhoomi

Coordinate phase ownership with the team before changing shared components or migrations. Start from the latest main branch.

```sh
git fetch origin
git switch -c feature/<short-name> origin/main
```

Run the checks documented in README.md. Review `git diff --cached` before committing, and keep credentials and generated files out of Git. Push the branch and open a pull request against main. Describe the behavior, verification, configuration, and any migration effects in the pull request. Resolve overlapping changes with the teammates involved.
