# Provider Switching Runbook

1. Freeze writes and take a verified backup.
2. Record current provider and capability profile.
3. Export canonical data using stable public IDs.
4. Validate export checksums and record counts.
5. Implement the new adapter against existing ports.
6. Run shared adapter conformance tests.
7. Verify unsupported operations remain explicit.
8. Import into an isolated environment.
9. Compare identity mapping and multilingual fields.
10. Run application and browser smoke checks.
11. Switch configuration offline with DATABASE_PROVIDER canonical and PERSISTENCE_PROVIDER deprecated.
12. Monitor, retain rollback artifacts, and document the result.
