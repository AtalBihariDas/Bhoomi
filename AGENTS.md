# Bhoomi development

Use the existing source as the foundation. Preserve working behavior and reuse components and migrations where practical. Keep dependencies minimal. Document compatibility, licensing, and free-tier constraints before introducing a dependency or service.

Keep Customer and Property Lister modes available to the same signed-in account through an always-accessible switcher. Use a light, responsive interface and reactive updates. Use persistent storage for application data and enforce access controls on the server and in the database. Cover loading, success, empty, and error states. Keep property comparison, EMI and affordability calculators, and the Indian land area converter in scope.

Before each phase, fetch origin, inspect teammates’ changes, and branch from the appropriate updated base. Commit and push functional milestones. Run relevant tests and a production build, then open or update a pull request. Never force-push or overwrite teammate contributions. Review migration effects before applying database changes. Keep credentials out of commits and service-role keys out of client code.

Update PROJECT_PROGRESS.md and TASKS.md with phase scope, decisions, changed files, dependencies, database changes, verification, configuration, blockers, and exact run commands. Update CHANGELOG.md for major changes.
