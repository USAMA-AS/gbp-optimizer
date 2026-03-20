# GBP Optimizer V1 — Architecture Lock

**Status:** Architecture locked. No application implementation until approved.

This document presents the canonical architecture in order: **PostgreSQL schema first**, then **screen map and user flow**. All supporting documents are referenced for implementation.

---

# Part 1: PostgreSQL Schema (V1)

## 1.1 Schema Reference

| Document | Description |
|----------|-------------|
| [database/01-schema-overview.md](./database/01-schema-overview.md) | Tables, enums, external IDs, conventions |
| [database/02-schema.sql](./database/02-schema.sql) | Full DDL — run against PostgreSQL |
| [database/03-relationships.md](./database/03-relationships.md) | FK relationships, cascades, polymorphic refs |

## 1.2 Schema Summary

**18 tables** in 4 groups:

| Group | Tables |
|-------|--------|
| Identity & Connections | `users`, `google_connections`, `business_accounts` |
| Location & Profile | `locations`, `categories`, `attributes`, `business_descriptions`, `services`, `posts`, `photo_assets`, `reviews`, `review_response_drafts`, `performance_snapshots` |
| Audit & Recommendations | `audit_scores`, `recommendations`, `approvals` |
| Change Tracking | `change_log` |

**24 enums** for type safety (user_role, recommendation_status, approval_decision, changelog_entity_type, etc.).

**External ID fields** on all Google-synced entities: `external_account_id`, `external_location_id`, `external_category_id`, etc.

**Timestamps** on all tables: `created_at`, `updated_at` (trigger-maintained).

**Run schema:**
```bash
psql -U postgres -d gbp_optimizer -f docs/database/02-schema.sql
```

---

# Part 2: Screen Map & User Flow (V1)

## 2.1 Screen Map Reference

| Document | Description |
|----------|-------------|
| [V1-Screen-Map-and-User-Flow.md](./V1-Screen-Map-and-User-Flow.md) | Full screen map, user flow, navigation, screen details |

## 2.2 Screen Summary

| Screen | Route | Purpose |
|--------|-------|---------|
| Login / Connect Google | `/`, `/login` | Auth, connect Google |
| Account & Location Picker | `/accounts`, `/locations` | Select locations, sync |
| Location Dashboard | `/locations/[id]` | Health overview, scores, summaries |
| Recommendations Queue | `/locations/[id]/recommendations` | Review, edit, approve, publish |
| Services Manager | `/locations/[id]/services` | Current services, AI suggestions |
| Reviews Center | `/locations/[id]/reviews` | Reviews, drafts, publish responses |
| Posts Center | `/locations/[id]/posts` | Drafts, ideas, publish posts |
| Approvals | `/locations/[id]/approvals` | Pending approval queue |
| Changelog | `/locations/[id]/changelog` | Change history |
| Settings | `/settings` | Users, roles, AI tone, sync |

## 2.3 User Flow (High Level)

```
Login → Connect Google → Account/Location Picker → Location Dashboard
                                                          │
                    ┌─────────────────────────────────────┼─────────────────────────────────────┐
                    ▼                 ▼                   ▼                   ▼                 ▼
            Recommendations    Services    Reviews    Posts    Approvals    Changelog
                    │
                    └──────────────────────────────────────┘
                                        │
                                        ▼
                                    Settings
```

---

# Architecture Documents (No Code)

The following documents define the full architecture. **None contain application implementation.**

| Document | Content |
|----------|---------|
| [01-technical-architecture.md](./01-technical-architecture.md) | Stack, modules, security, deployment |
| [02-database-schema.md](./02-database-schema.md) | Entity reference (pre-SQL) |
| [Technical-Architecture-and-Phased-MVP.md](./Technical-Architecture-and-Phased-MVP.md) | Architecture + phased backlog |
| [API-Routes-and-Service-Architecture.md](./API-Routes-and-Service-Architecture.md) | API routes, service layer |
| [05-v1-build-backlog.md](./05-v1-build-backlog.md) | Detailed task backlog |

---

# Implementation Readiness

When approved to implement:

1. **Schema:** Run `docs/database/02-schema.sql` (or use Prisma migrations from schema)
2. **API:** Follow `API-Routes-and-Service-Architecture.md`
3. **UI:** Follow `V1-Screen-Map-and-User-Flow.md`
4. **Backlog:** Use `Technical-Architecture-and-Phased-MVP.md` and `05-v1-build-backlog.md`

**Do not start implementation until architecture lock is approved.**
