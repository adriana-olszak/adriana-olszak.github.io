---
term: Outbox pattern
short: Store outgoing events in the same transaction as the data, then publish them separately.
aliases: [Transactional outbox]
related: [tdd]
---

The outbox pattern avoids dual writes between a database and a message broker.
