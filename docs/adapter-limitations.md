# Adapter limitations

## PocketBase persistence adapter

- PocketBase REST does not expose a general multi-record transaction boundary used by this application. The persistence capability profile therefore reports `transactions: 'none'`.
- Signup compensating cleanup is not atomic; the API records a compensating action when a later signup step fails.
- Live PocketBase migration, live empty-database startup, and remote gateway operations are not proven in this repository snapshot because no authenticated endpoint was configured.
- Stable `public_id` and provider-internal `pb_record_id` mapping is enforced by the adapter, but public IDs never grant authorization by themselves.

## Mail adapters

- SMTP adapter sends plain text from the first localized template and reports `providerMessageId` from the configured gateway.
- Console adapter logs localized mail in development and returns `providerMessageId: null`.
- Neither adapter sends credentials or privileged tokens to the browser.
