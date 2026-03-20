# GBP Optimizer — Documentation Index

Documentation for the GBP Optimizer V1 internal tool. All documents are focused on Google Business Profile optimization only.

**Architecture is locked.** No application implementation until approved.

---

## Architecture Lock (Start Here)

| Document | Description |
|----------|-------------|
| [**ARCHITECTURE-LOCK**](./ARCHITECTURE-LOCK.md) | Canonical order: 1) PostgreSQL schema, 2) Screen map & user flow. Links to all architecture docs. |

---

## Part 1: PostgreSQL Schema

| Document | Description |
|----------|-------------|
| [database/01-schema-overview.md](./database/01-schema-overview.md) | Tables, enums, conventions |
| [database/02-schema.sql](./database/02-schema.sql) | Full DDL |
| [database/03-relationships.md](./database/03-relationships.md) | Relationships, cascades |

---

## Part 2: Screen Map & User Flow

| Document | Description |
|----------|-------------|
| [V1-Screen-Map-and-User-Flow.md](./V1-Screen-Map-and-User-Flow.md) | Screens, routes, flows, navigation |

---

## Additional Architecture

| Document | Description |
|----------|-------------|
| [Technical Architecture & Phased MVP](./Technical-Architecture-and-Phased-MVP.md) | Stack, modules, phased backlog |
| [API Routes & Service Architecture](./API-Routes-and-Service-Architecture.md) | API routes, service layer |
| [V1 API Route Map & Service Architecture](./V1-API-Route-Map-and-Service-Architecture.md) | Implementation-ready route map, request/response, jobs, flows |
| [05-v1-build-backlog.md](./05-v1-build-backlog.md) | Detailed task backlog |
| [MVP-Build-Order.md](./MVP-Build-Order.md) | Phased build order with backend/frontend, dependencies, DoD |

---

## Reference Documents

| # | Document | Description |
|---|----------|-------------|
| 01 | [Technical Architecture](./01-technical-architecture.md) | Detailed architecture, modules, security, deployment |
| 02 | [Database Schema](./02-database-schema.md) | Relational schema for all entities, indexes, Prisma reference |
| 03 | [API Routes & Services](./03-api-routes-and-services.md) | REST API map, service layer structure, request/response patterns |
| 04 | [V1 Screen Map](./04-v1-screen-map.md) | Screens, routes, modules, navigation, component reuse |
| 05 | [V1 Build Backlog](./05-v1-build-backlog.md) | Detailed prioritized backlog (task-level) |

---

## Quick Reference

- **Auth:** NextAuth + Google OAuth, roles: Admin, Strategist, Specialist, Viewer
- **Stack:** Next.js, TypeScript, PostgreSQL, Prisma, BullMQ, AI provider (OpenAI/Anthropic)
- **Core Flow:** Connect → Sync → Audit → Recommend → Approve → Publish → Log
