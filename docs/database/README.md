# GBP Optimizer V1 — PostgreSQL Schema

| Document | Description |
|----------|-------------|
| [01-schema-overview.md](./01-schema-overview.md) | Tables, enums, external IDs, conventions |
| [02-schema.sql](./02-schema.sql) | Full DDL (run against PostgreSQL) |
| [03-relationships.md](./03-relationships.md) | FK relationships, cascades, sync rules |
| [04-Schema-Critical-Review.md](./04-Schema-Critical-Review.md) | Pre-implementation review, risks, recommendations |

## Quick Start

```bash
psql -U postgres -d gbp_optimizer -f docs/database/02-schema.sql
```

Requires: PostgreSQL 12+, `uuid-ossp` extension.
