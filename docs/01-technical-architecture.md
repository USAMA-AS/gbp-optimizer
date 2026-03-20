# GBP Optimizer — Technical Architecture

## Document Purpose
This document defines the technical architecture for GBP Optimizer V1, an internal AI-assisted application for auditing, organizing, improving, and managing Google Business Profile listings.

---

## 1. Architecture Overview

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Next.js / React Admin Interface (SSR + Client Components)            │   │
│  │  - Auth (Google OAuth + Session)                                       │   │
│  │  - Dashboard, Recommendations, Reviews, Posts, Settings                │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API LAYER                                       │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Next.js API Routes / Node.js REST API                                 │   │
│  │  - Auth middleware                                                     │   │
│  │  - Role-based access control                                           │   │
│  │  - Request validation                                                  │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            SERVICE LAYER                                     │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ │
│  │   Auth     │ │  Google    │ │  Location  │ │   Audit    │ │     AI     │ │
│  │  Module    │ │Integration │ │   Sync     │ │   Engine   │ │   Engine   │ │
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘ └────────────┘ │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐                               │
│  │  Approval  │ │ Publishing │ │  Changelog │                               │
│  │   Engine   │ │   Engine   │ │  / Analytics│                              │
│  └────────────┘ └────────────┘ └────────────┘                               │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          DATA & EXTERNAL LAYER                               │
│  ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────────┐ │
│  │  PostgreSQL        │  │  Background Queue   │  │  Google My Business    │ │
│  │  (Prisma ORM)      │  │  (e.g., BullMQ)     │  │  API v4.9              │ │
│  └────────────────────┘  └────────────────────┘  └────────────────────────┘ │
│  ┌────────────────────┐                                                     │
│  │  AI Provider       │  (OpenAI / Anthropic / Configurable)                 │
│  │  API               │                                                     │
│  └────────────────────┘                                                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Core Principles
- **Separation of concerns**: Auth, Google integration, AI, and business logic are isolated modules.
- **Modular integration**: Google API changes are isolated to the integration layer.
- **AI-assisted, human-approved**: AI generates suggestions; approval and publish flows are explicit and logged.
- **Observability**: All changes are logged; sync and publish operations produce traceable records.

---

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | Next.js 14+ (App Router) | Admin interface, SSR, API routes |
| **UI** | React, Tailwind CSS | Components, styling |
| **Backend** | Node.js, TypeScript | API, services, workers |
| **Database** | PostgreSQL | Primary data store |
| **ORM** | Prisma | Schema, migrations, queries |
| **Auth** | NextAuth.js + Google OAuth | User auth and Google linking |
| **Queue** | BullMQ + Redis | Background sync, recommendation generation |
| **AI** | Provider-agnostic (OpenAI/Anthropic) | Recommendations, drafts, summaries |
| **Secrets** | Environment variables / Vault | Tokens, API keys |
| **Hosting** | Vercel / Railway / similar | App, DB, workers |

---

## 3. Architectural Modules

### 3.1 Auth Module
**Responsibilities:**
- Internal user sign-in (email/password or OAuth)
- Google OAuth for GBP access
- Session management and JWT/session cookies
- Role-based access control (Admin, Strategist, Specialist, Viewer)

**Dependencies:** NextAuth.js, Prisma

---

### 3.2 Google Integration Module
**Responsibilities:**
- OAuth token acquisition and refresh
- Mapping between Google My Business API and internal schema
- Account and location retrieval
- Publish requests for supported fields
- Rate limiting, retries, error capture

**Design:** Single abstraction layer (`GoogleGBPService`). API version changes are confined here.

**Key Interfaces:**
- `listAccounts()`, `listLocations(accountId)`
- `getLocationDetails(locationId)`, `syncLocation(locationId)`
- `updateField(locationId, field, value)`, `publishPost()`, `respondToReview()`

---

### 3.3 Location Sync Module
**Responsibilities:**
- Triggering and scheduling syncs
- Fetching and normalizing profile data from Google
- Upserting Location, Category, Attribute, Service, Post, PhotoAsset, Review, etc.
- Storing last sync timestamp and sync status

**Dependencies:** Google Integration Module, Prisma, Queue

---

### 3.4 Audit Engine
**Responsibilities:**
- Computing sub-scores (completeness, category quality, services, description, reviews, posts, media, attributes, engagement)
- Calculating overall audit score with configurable weights
- Storing `AuditScore` records
- Providing score rationale and improvement suggestions

**Dependencies:** Prisma, Location data

---

### 3.5 AI Recommendation Engine
**Responsibilities:**
- Generating recommendations by type (category, service, description, post, review response, media)
- Producing drafts (descriptions, posts, review responses)
- Summarization, keyword/theme extraction, prioritization
- Configurable prompts and model selection

**Design:** Provider-agnostic service. Prompts and model routing are configurable.

**Dependencies:** AI provider API, Prisma

---

### 3.6 Approval Engine
**Responsibilities:**
- Managing recommendation status lifecycle (new → drafted → needs_review → approved/rejected → published)
- Enforcing role-based approval rules
- Recording Approval entities and audit trail

**Dependencies:** Prisma, User roles

---

### 3.7 Publishing Engine
**Responsibilities:**
- Validating approved recommendations before publish
- Calling Google Integration Module to push changes
- Updating local entity status
- Creating ChangeLog entries
- Handling failures (retry, preserve draft, surface errors)

**Dependencies:** Google Integration Module, Prisma, Approval Engine

---

### 3.8 Changelog / Analytics Module
**Responsibilities:**
- Recording ChangeLog entries for all tracked changes
- Supporting before/after comparison
- Providing activity history for dashboards and reports

**Dependencies:** Prisma

---

## 4. Security Architecture

### 4.1 Authentication Flow
1. User signs in via NextAuth (internal or Google).
2. To connect GBP: user completes Google OAuth with scopes for My Business API.
3. Tokens are stored securely (encrypted at rest); only refresh token reference and expiry are in DB.

### 4.2 Authorization
- All API routes enforce authentication.
- Role checks on sensitive endpoints (approve, publish, settings).
- Location-level access: users see only locations tied to their connected accounts.

### 4.3 Data Protection
- Sensitive tokens never returned to client.
- PII in logs minimized; audit logs exclude full token values.

---

## 5. Background Job Architecture

### 5.1 Job Types
| Job | Trigger | Frequency | Module |
|-----|---------|-----------|--------|
| Location Sync | Manual, scheduled | Per config | Location Sync |
| Recommendation Generation | Post-sync, manual | On demand | AI Engine |
| Token Refresh | Proactive | Before expiry | Google Integration |
| Audit Refresh | Post-sync | Per sync | Audit Engine |

### 5.2 Queue Design
- Redis-backed BullMQ.
- Separate queues: `sync`, `recommendations`, `maintenance`.
- Retry policies and dead-letter handling for failed jobs.

---

## 6. Error Handling Strategy

- **API errors**: Structured JSON responses with codes and messages.
- **Google API errors**: Caught, normalized, logged; user sees actionable message.
- **Publish failures**: Status updated to `failed`; error stored; retry option exposed.
- **AI failures**: Graceful fallback; recommendations marked appropriately.

---

## 7. Deployment Architecture

### 7.1 Environments
- **Development**: Local PostgreSQL, Redis; mock Google API optional.
- **Staging**: Cloud-hosted DB, Redis; sandbox Google API.
- **Production**: Managed PostgreSQL, Redis; production Google API credentials.

### 7.2 Components
- Web app (Next.js) as serverless or container.
- Background workers (separate process or serverless workers).
- Database with automated backups.
- Secrets in environment or secret manager.

---

## 8. Monitoring and Observability

- **Application logs**: Structured logging for API, sync, and publish operations.
- **Sync logs**: Success/failure, record counts, errors.
- **ChangeLog**: Audit trail for all approved and published changes.
- **Health checks**: DB, Redis, external API availability.

---

## 9. V1 Scope Boundaries

**In Scope:**
- GBP optimization only
- Profile sync, audit, recommendations, approval, publish
- Reviews and posts management
- Changelog and basic performance snapshots

**Out of Scope (V2+):**
- Website/blog generation
- Citation management
- Rank tracking
- Competitor scraping
- Multi-platform reputation
