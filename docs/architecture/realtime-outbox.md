# Realtime Outbox & Queue Strategy

Realtime events are normalized into domain-safe `DomainEvent` records. UI components never subscribe to provider events directly.

The MVP uses an in-process outbox. A publication or community action writes an outbox record; a small dispatcher publishes accepted events through `RealtimePort`. Replay is not claimed.

A later stage may replace the in-process dispatcher with a durable queue or external broker when measured volume, delivery retries, or multi-process deployment justify it. Redis or distributed queues are not introduced in the MVP.
