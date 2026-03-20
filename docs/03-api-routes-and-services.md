# GBP Optimizer — API Routes and Service Layer Structure

## Overview
This document maps API routes to service layer calls. All routes assume authentication; role checks are noted where required.

---

## 1. Route Prefixes and Conventions

| Prefix | Purpose |
|--------|---------|
| `/api/auth` | NextAuth + internal auth |
| `/api/google` | Google connection, OAuth callback |
| `/api/accounts` | Business accounts |
| `/api/locations` | Locations, sync, dashboard |
| `/api/recommendations` | Recommendations queue |
| `/api/reviews` | Reviews and response drafts |
| `/api/posts` | Post drafts and history |
| `/api/services` | Service management |
| `/api/audit` | Audit scores |
| `/api/changelog` | Change history |
| `/api/settings` | User, org settings |

**Conventions:**
- REST-style: `GET` (list/read), `POST` (create), `PATCH` (update), `DELETE` (delete)
- IDs in path: `/api/locations/[id]`
- Query params for filters: `?status=approved&type=service`

---

## 2. API Route Map

### 2.1 Auth

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/auth/session` | Current session | NextAuth | Any |
| POST | `/api/auth/signin` | Sign in | NextAuth | Any |
| POST | `/api/auth/signout` | Sign out | NextAuth | Any |
| GET | `/api/auth/callback/google` | Google OAuth callback | NextAuth | Any |

---

### 2.2 Google Connection

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/google/connections` | List user's Google connections | AuthService, GoogleConnectionService | Admin, Strategist, Specialist |
| POST | `/api/google/connections` | Initiate Google OAuth link | GoogleConnectionService | Admin, Strategist, Specialist |
| DELETE | `/api/google/connections/[id]` | Revoke connection | GoogleConnectionService | Admin |
| GET | `/api/google/connections/[id]/status` | Token status, validity | GoogleIntegrationService | Admin, Strategist, Specialist |
| POST | `/api/google/connections/[id]/refresh` | Force token refresh | GoogleIntegrationService | Admin |

---

### 2.3 Business Accounts

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/accounts` | List accounts for user's connections | AccountService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/accounts/[id]` | Account detail + locations summary | AccountService | Admin, Strategist, Specialist, Viewer |
| POST | `/api/accounts/sync` | Fetch accounts from Google for connection | LocationSyncService, GoogleIntegrationService | Admin, Strategist, Specialist |

---

### 2.4 Locations

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/locations` | List locations (filter by account) | LocationService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/locations/[id]` | Full location detail | LocationService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/locations/[id]/dashboard` | Dashboard data (scores, counts) | LocationService, AuditService | Admin, Strategist, Specialist, Viewer |
| POST | `/api/locations/sync` | Sync selected locations | LocationSyncService | Admin, Strategist, Specialist |
| POST | `/api/locations/[id]/sync` | Sync single location | LocationSyncService | Admin, Strategist, Specialist |
| GET | `/api/locations/[id]/categories` | Categories | LocationService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/locations/[id]/attributes` | Attributes | LocationService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/locations/[id]/services` | Services | LocationService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/locations/[id]/description` | Business description | LocationService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/locations/[id]/performance` | Performance snapshots | LocationService | Admin, Strategist, Specialist, Viewer |

---

### 2.5 Audit

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/audit/locations/[id]` | Latest audit for location | AuditService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/audit/locations/[id]/history` | Audit history | AuditService | Admin, Strategist, Specialist, Viewer |
| POST | `/api/audit/locations/[id]/run` | Trigger audit run | AuditService | Admin, Strategist, Specialist |

---

### 2.6 Recommendations

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/recommendations` | List (filter by location, status, type) | RecommendationService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/recommendations/[id]` | Single recommendation | RecommendationService | Admin, Strategist, Specialist, Viewer |
| POST | `/api/recommendations/generate` | Generate AI recommendations for location | AIRecommendationEngine | Admin, Strategist |
| PATCH | `/api/recommendations/[id]` | Edit draft | RecommendationService | Admin, Strategist, Specialist |
| POST | `/api/recommendations/[id]/submit` | Submit for approval | ApprovalEngine | Admin, Strategist, Specialist |
| POST | `/api/recommendations/[id]/approve` | Approve | ApprovalEngine | Admin, Strategist |
| POST | `/api/recommendations/[id]/reject` | Reject | ApprovalEngine | Admin, Strategist |
| POST | `/api/recommendations/[id]/publish` | Publish to Google | PublishingEngine | Admin, Strategist (or Specialist if permitted) |
| POST | `/api/recommendations/publish-batch` | Batch publish approved | PublishingEngine | Admin, Strategist |

---

### 2.7 Reviews

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/reviews` | List reviews (filter by location, status) | ReviewService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/reviews/[id]` | Review + drafts | ReviewService | Admin, Strategist, Specialist, Viewer |
| POST | `/api/reviews/[id]/draft` | Generate AI response draft | AIRecommendationEngine | Admin, Strategist, Specialist |
| POST | `/api/reviews/[id]/drafts` | Create/edit draft | ReviewService | Admin, Strategist, Specialist |
| PATCH | `/api/reviews/drafts/[id]` | Update draft | ReviewService | Admin, Strategist, Specialist |
| POST | `/api/reviews/drafts/[id]/approve` | Approve draft | ApprovalEngine | Admin, Strategist |
| POST | `/api/reviews/drafts/[id]/publish` | Publish response | PublishingEngine | Admin, Strategist, Specialist |
| GET | `/api/reviews/themes` | Recurring themes (location) | ReviewService, AIRecommendationEngine | Admin, Strategist, Specialist, Viewer |

---

### 2.8 Posts

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/posts` | List posts (filter by location) | PostService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/posts/[id]` | Single post | PostService | Admin, Strategist, Specialist, Viewer |
| POST | `/api/posts/draft` | Generate AI post draft | AIRecommendationEngine | Admin, Strategist, Specialist |
| POST | `/api/posts` | Create post draft | PostService | Admin, Strategist, Specialist |
| PATCH | `/api/posts/[id]` | Update draft | PostService | Admin, Strategist, Specialist |
| POST | `/api/posts/[id]/approve` | Approve for publish | ApprovalEngine | Admin, Strategist |
| POST | `/api/posts/[id]/publish` | Publish to GBP | PublishingEngine | Admin, Strategist, Specialist |
| GET | `/api/posts/ideas` | Post ideas for location | AIRecommendationEngine | Admin, Strategist, Specialist, Viewer |

---

### 2.9 Services

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/services` | List services (filter by location) | ServiceManager | Admin, Strategist, Specialist, Viewer |
| POST | `/api/services/suggestions` | AI service suggestions | AIRecommendationEngine | Admin, Strategist, Specialist |
| POST | `/api/services` | Add service (as recommendation) | RecommendationService | Admin, Strategist, Specialist |
| PATCH | `/api/services/[id]` | Update service | ServiceManager | Admin, Strategist |

---

### 2.10 Changelog

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/changelog` | List changes (filter by location, date, user) | ChangelogService | Admin, Strategist, Specialist, Viewer |
| GET | `/api/changelog/[id]` | Single change detail | ChangelogService | Admin, Strategist, Specialist, Viewer |

---

### 2.11 Settings

| Method | Route | Description | Service | Roles |
|--------|-------|-------------|---------|-------|
| GET | `/api/settings/users` | List users | UserService | Admin |
| POST | `/api/settings/users` | Create user | UserService | Admin |
| PATCH | `/api/settings/users/[id]` | Update user/role | UserService | Admin |
| GET | `/api/settings` | Org/app settings | SettingsService | Admin |
| PATCH | `/api/settings` | Update settings | SettingsService | Admin |

---

## 3. Service Layer Structure

### 3.1 Directory Layout

```
src/
├── lib/
│   ├── auth.ts              # Session, role checks
│   ├── db.ts                # Prisma client
│   └── errors.ts            # API error types
├── services/
│   ├── auth/
│   │   └── AuthService.ts
│   ├── google/
│   │   ├── GoogleConnectionService.ts
│   │   ├── GoogleIntegrationService.ts   # API client abstraction
│   │   └── tokenManager.ts
│   ├── locations/
│   │   ├── LocationService.ts
│   │   └── LocationSyncService.ts
│   ├── accounts/
│   │   └── AccountService.ts
│   ├── audit/
│   │   └── AuditService.ts
│   ├── recommendations/
│   │   ├── RecommendationService.ts
│   │   ├── ApprovalEngine.ts
│   │   └── PublishingEngine.ts
│   ├── reviews/
│   │   └── ReviewService.ts
│   ├── posts/
│   │   └── PostService.ts
│   ├── services/
│   │   └── ServiceManager.ts
│   ├── ai/
│   │   ├── AIRecommendationEngine.ts
│   │   ├── providers/
│   │   │   ├── OpenAIProvider.ts
│   │   │   └── AnthropicProvider.ts
│   │   └── prompts/
│   │       ├── category.ts
│   │       ├── service.ts
│   │       ├── description.ts
│   │       ├── post.ts
│   │       └── reviewResponse.ts
│   ├── changelog/
│   │   └── ChangelogService.ts
│   ├── settings/
│   │   ├── UserService.ts
│   │   └── SettingsService.ts
│   └── index.ts             # Re-exports
├── api/
│   ├── auth/
│   │   └── [...nextauth]/
│   │       └── route.ts
│   ├── google/
│   │   ├── connections/
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       ├── status/
│   │   │       │   └── route.ts
│   │   │       └── refresh/
│   │   │           └── route.ts
│   │   └── callback/
│   │       └── route.ts
│   ├── accounts/
│   │   ├── route.ts
│   │   ├── [id]/
│   │   │   └── route.ts
│   │   └── sync/
│   │       └── route.ts
│   ├── locations/
│   │   ├── route.ts
│   │   ├── sync/
│   │   │   └── route.ts
│   │   └── [id]/
│   │       ├── route.ts
│   │       ├── dashboard/
│   │       │   └── route.ts
│   │       ├── sync/
│   │       │   └── route.ts
│   │       ├── categories/
│   │       │   └── route.ts
│   │       ├── services/
│   │       │   └── route.ts
│   │       ├── description/
│   │       │   └── route.ts
│   │       └── performance/
│   │           └── route.ts
│   ├── audit/
│   │   └── locations/
│   │       └── [id]/
│   │           ├── route.ts
│   │           ├── history/
│   │           │   └── route.ts
│   │           └── run/
│   │               └── route.ts
│   ├── recommendations/
│   │   ├── route.ts
│   │   ├── generate/
│   │   │   └── route.ts
│   │   ├── publish-batch/
│   │   │   └── route.ts
│   │   └── [id]/
│   │       ├── route.ts
│   │       ├── submit/
│   │       │   └── route.ts
│   │       ├── approve/
│   │       │   └── route.ts
│   │       ├── reject/
│   │       │   └── route.ts
│   │       └── publish/
│   │           └── route.ts
│   ├── reviews/
│   │   ├── route.ts
│   │   ├── themes/
│   │   │   └── route.ts
│   │   ├── [id]/
│   │   │   ├── route.ts
│   │   │   ├── draft/
│   │   │   │   └── route.ts
│   │   │   └── drafts/
│   │   │       └── route.ts
│   │   └── drafts/
│   │       └── [id]/
│   │           ├── route.ts
│   │           ├── approve/
│   │           │   └── route.ts
│   │           └── publish/
│   │               └── route.ts
│   ├── posts/
│   │   ├── route.ts
│   │   ├── draft/
│   │   │   └── route.ts
│   │   ├── ideas/
│   │   │   └── route.ts
│   │   └── [id]/
│   │       ├── route.ts
│   │       ├── approve/
│   │       │   └── route.ts
│   │       └── publish/
│   │           └── route.ts
│   ├── services/
│   │   ├── route.ts
│   │   ├── suggestions/
│   │   │   └── route.ts
│   │   └── [id]/
│   │       └── route.ts
│   ├── changelog/
│   │   ├── route.ts
│   │   └── [id]/
│   │       └── route.ts
│   └── settings/
│       ├── route.ts
│       ├── users/
│       │   ├── route.ts
│       │   └── [id]/
│       │       └── route.ts
│       └── ...
├── middleware.ts            # Auth check, role enforcement
├── jobs/                    # Background workers
│   ├── syncLocations.ts
│   ├── generateRecommendations.ts
│   └── refreshTokens.ts
└── ...
```

---

### 3.2 Service Responsibilities (Summary)

| Service | Primary Responsibilities |
|---------|--------------------------|
| **AuthService** | Session validation, role lookup |
| **GoogleConnectionService** | CRUD connections, link OAuth |
| **GoogleIntegrationService** | GMB API calls, field mapping, publish |
| **LocationSyncService** | Orchestrate sync, normalize data, queue jobs |
| **LocationService** | Read location, dashboard aggregates |
| **AccountService** | List accounts, location summaries |
| **AuditService** | Compute scores, store AuditScore |
| **RecommendationService** | CRUD recommendations, filters |
| **AIRecommendationEngine** | Generate all AI outputs |
| **ApprovalEngine** | Submit, approve, reject |
| **PublishingEngine** | Validate, call Google, log |
| **ReviewService** | Reviews, drafts CRUD |
| **PostService** | Posts CRUD |
| **ServiceManager** | Services CRUD |
| **ChangelogService** | Read changelog |
| **UserService** | User CRUD (Admin) |
| **SettingsService** | Org settings |

---

## 4. Request/Response Patterns

### 4.1 Standard Success Response
```json
{
  "data": { ... },
  "meta": { "total": 10, "page": 1 }
}
```

### 4.2 Standard Error Response
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "You do not have permission to perform this action"
  }
}
```

### 4.3 Pagination
- Query params: `page`, `limit` (default 20, max 100)
- Response meta: `total`, `page`, `limit`, `totalPages`
