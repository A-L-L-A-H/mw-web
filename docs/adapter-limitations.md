# Adapter limitations

## PocketBase persistence adapter

- PocketBase REST does not expose a general multi-record transaction boundary used by this application. The persistence capability profile therefore reports `transactions: 'none'`.
- Signup compensating cleanup is not atomic; the API records a compensating action when a later signup step fails.
- Live PocketBase migration, live empty-database startup, and remote gateway operations are not proven in this repository snapshot because no authenticated endpoint was configured.
- Stable `public_id` and provider-internal `pb_record_id` mapping is enforced by the adapter, but public IDs never grant authorization by themselves.
- The API connects with an admin token, which bypasses PocketBase collection `listRule`/`viewRule` ACLs. Authorization is enforced at the API layer (permission middleware plus published-only filtering for callers without `knowledge.document.workflow`), not by PocketBase rules. Any new route that reads records through the gateway must apply its own permission and visibility checks; never expose the gateway or admin token to untrusted callers.
- Filter values interpolated into PocketBase `filter` expressions must pass through `escapeFilterValue` first; caller-supplied `request.filter` expressions are internal-only and must never contain raw user input.

## Mail adapters

- SMTP adapter sends plain text from the first localized template and reports `providerMessageId` from the configured gateway.
- Console adapter logs localized mail in development and returns `providerMessageId: null`.
- Neither adapter sends credentials or privileged tokens to the browser.
