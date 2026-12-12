# Phase 8 hosted SQL Editor run

These are the exact SQL Editor scripts used for the Bhoomi hosted Phase 8 rollout. They are archived outside `supabase/migrations` so the CLI continues to use the original canonical migrations.

1. [Dry run](dry-run.sql) executes the canonical migration bodies in one transaction, checks permissions and area normalization, and rolls back.
2. [Apply 012](apply-012.sql) requires exact history through 011 and records 012 in the same transaction as its schema changes.
3. [Apply 013](apply-013.sql) requires exact history through 012 and records 013 in the same transaction as its schema changes.

The hosted project already has both migrations. These scripts reject an unexpected history. Use them only on a project at the matching version. Keep migration files and history entries consistent when using the SQL Editor. The default backup guidance for other deployments remains in the project README.

The [backend regression suite](../../tests/backend.sql) uses rollback-only fixtures. Its original SQL was followed by a success-marker `SELECT` when run in the editor.
