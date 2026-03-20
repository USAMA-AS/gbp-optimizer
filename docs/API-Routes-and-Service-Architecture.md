# GBP Optimizer V1 — API Route Structure & Service Layer Architecture

## 1. API Overview

**Base path:** `/api`  
**Auth:** All routes (except auth callback) require session. Role checks noted per route.  
**Conventions:** REST-style verbs; IDs in path; filters via query params (`?status=approved&locationId=...`).

---

## 2. Route Structure by Domain

### 2.1 Auth Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/auth/session` | Current session / user | Any |
| POST | `/api/auth/signin` | Sign in (credentials or OAuth) | — |
| POST | `/api/auth/signout` | Sign out | Any |
| GET | `/api/auth/callback/google` | Google OAuth callback | — |

**Implementation:** NextAuth.js handles these; custom routes only if extending.

---

### 2.2 Google Connection Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/google/connections` | List user's Google connections | Admin, Strategist, Specialist |
| POST | `/api/google/connections` | Initiate Google OAuth link | Admin, Strategist, Specialist |
| DELETE | `/api/google/connections/[id]` | Revoke connection | Admin |
| GET | `/api/google/connections/[id]/status` | Token status, expiry | Admin, Strategist, Specialist |
| POST | `/api/google/connections/[id]/refresh` | Force token refresh | Admin |

**Services:** `GoogleConnectionService`, `GoogleIntegrationService` (token status/refresh)

---

### 2.3 Location Sync Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| POST | `/api/accounts/sync` | Fetch accounts from Google for a connection | Admin, Strategist, Specialist |
| POST | `/api/locations/sync` | Sync selected locations (body: `{ locationIds: string[] }`) | Admin, Strategist, Specialist |
| POST | `/api/locations/[id]/sync` | Sync single location | Admin, Strategist, Specialist |
| GET | `/api/locations/[id]/sync/status` | Current sync status, last sync, error | All |

**Services:** `LocationSyncService`, `GoogleIntegrationService`

---

### 2.4 Dashboard Data Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/accounts` | List business accounts for user's connections | All |
| GET | `/api/accounts/[id]` | Account detail + locations summary | All |
| GET | `/api/locations` | List locations (query: `?accountId=`) | All |
| GET | `/api/locations/[id]` | Full location detail | All |
| GET | `/api/locations/[id]/dashboard` | Dashboard aggregates: scores, counts, summaries | All |

**Dashboard payload includes:**
- Overview (name, status, last sync, optimization score, completion %, pending count)
- Latest audit score
- Module summaries (services count, unresponded reviews, draft count, etc.)
- Top recommendations (preview)
- Recent changelog entries

**Services:** `LocationService`, `AccountService`, `AuditService`, `ChangelogService`, `RecommendationService`

---

### 2.5 Recommendations Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/recommendations` | List (query: `locationId`, `status`, `type`, `priority`, `page`, `limit`) | All |
| GET | `/api/recommendations/[id]` | Single recommendation | All |
| POST | `/api/recommendations/generate` | Generate AI recommendations (body: `{ locationId }`) | Admin, Strategist |
| POST | `/api/recommendations` | Create manual recommendation | Admin, Strategist, Specialist |
| PATCH | `/api/recommendations/[id]` | Edit draft (title, summary, proposed_value_json) | Admin, Strategist, Specialist |
| DELETE | `/api/recommendations/[id]` | Delete (soft or hard) recommendation | Admin, Strategist |

**Services:** `RecommendationService`, `AIRecommendationEngine`

---

### 2.6 Approvals Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| POST | `/api/recommendations/[id]/submit` | Submit for approval (status → needs_review) | Admin, Strategist, Specialist |
| POST | `/api/recommendations/[id]/approve` | Approve recommendation | Admin, Strategist |
| POST | `/api/recommendations/[id]/reject` | Reject (body: `{ notes? }`) | Admin, Strategist |
| POST | `/api/reviews/drafts/[id]/approve` | Approve review response draft | Admin, Strategist |
| POST | `/api/reviews/drafts/[id]/reject` | Reject review draft | Admin, Strategist |
| POST | `/api/posts/[id]/approve` | Approve post draft | Admin, Strategist |
| POST | `/api/posts/[id]/reject` | Reject post draft | Admin, Strategist |
| GET | `/api/approvals/pending` | List items awaiting approval (query: `locationId`, `entityType`) | Admin, Strategist |

**Services:** `ApprovalEngine`, `RecommendationService`, `ReviewService`, `PostService`

---

### 2.7 Publish Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| POST | `/api/recommendations/[id]/publish` | Publish approved recommendation to Google | Admin, Strategist, Specialist* |
| POST | `/api/recommendations/publish-batch` | Batch publish (body: `{ recommendationIds: string[] }`) | Admin, Strategist, Specialist* |
| POST | `/api/reviews/drafts/[id]/publish` | Publish review response to Google | Admin, Strategist, Specialist* |
| POST | `/api/posts/[id]/publish` | Publish post to GBP | Admin, Strategist, Specialist* |

*Specialist only if permission granted via settings.

**Services:** `PublishingEngine`, `GoogleIntegrationService`, `ChangelogService` (logging)

---

### 2.8 Reviews Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/reviews` | List reviews (query: `locationId`, `responseStatus`, `page`, `limit`) | All |
| GET | `/api/reviews/[id]` | Review + drafts | All |
| POST | `/api/reviews/[id]/draft` | Generate AI response draft | Admin, Strategist, Specialist |
| POST | `/api/reviews/[id]/drafts` | Create draft (body: `{ draftText, tone? }`) | Admin, Strategist, Specialist |
| PATCH | `/api/reviews/drafts/[id]` | Update draft | Admin, Strategist, Specialist |
| GET | `/api/reviews/themes` | Recurring themes (query: `locationId`) | All |

**Services:** `ReviewService`, `AIRecommendationEngine`, `ApprovalEngine`, `PublishingEngine`

---

### 2.9 Posts Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/posts` | List posts (query: `locationId`, `publishStatus`, `page`, `limit`) | All |
| GET | `/api/posts/[id]` | Single post | All |
| POST | `/api/posts/draft` | Generate AI post draft (body: `{ locationId, topic? }`) | Admin, Strategist, Specialist |
| POST | `/api/posts` | Create post draft | Admin, Strategist, Specialist |
| PATCH | `/api/posts/[id]` | Update draft | Admin, Strategist, Specialist |
| GET | `/api/posts/ideas` | Post ideas for location (query: `locationId`) | All |

**Services:** `PostService`, `AIRecommendationEngine`, `ApprovalEngine`, `PublishingEngine`

---

### 2.10 Services Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/services` | List services (query: `locationId`, `status`) | All |
| GET | `/api/services/[id]` | Single service | All |
| POST | `/api/services/suggestions` | AI service suggestions (body: `{ locationId }`) | Admin, Strategist, Specialist |
| POST | `/api/services` | Add service as recommendation (body: `{ locationId, serviceName, description?, ... }`) | Admin, Strategist, Specialist |
| PATCH | `/api/services/[id]` | Update service | Admin, Strategist |

**Services:** `ServiceManager`, `AIRecommendationEngine`, `RecommendationService`

---

### 2.11 Audit Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/audit/locations/[id]` | Latest audit for location | All |
| GET | `/api/audit/locations/[id]/history` | Audit history (query: `limit`, `offset`) | All |
| POST | `/api/audit/locations/[id]/run` | Trigger audit run | Admin, Strategist, Specialist |

**Services:** `AuditService`

---

### 2.12 Changelog Routes

| Method | Route | Description | Roles |
|--------|-------|-------------|-------|
| GET | `/api/changelog` | List changes (query: `locationId`, `entityType`, `startDate`, `endDate`, `userId`, `page`, `limit`) | All |
| GET | `/api/changelog/[id]` | Single change detail with full diff | All |

**Services:** `ChangelogService`

---

## 3. Internal Services & Modules

### 3.1 Google Sync Module

**Purpose:** Sync GBP data from Google into the local database.

**Components:**

| Component | Responsibility |
|-----------|----------------|
| **GoogleIntegrationService** | Low-level GMB API client: list accounts, list locations, get location details, rate limiting, retries, error handling |
| **LocationSyncService** | Orchestration: fetch from Google, map to internal schema, upsert Location, Category, Attribute, BusinessDescription, Service, Post, PhotoAsset, Review, PerformanceSnapshot |
| **TokenManager** | OAuth token storage, refresh, expiry handling |

**Key Methods:**
- `GoogleIntegrationService.listAccounts(connectionId)`
- `GoogleIntegrationService.listLocations(accountId)`
- `GoogleIntegrationService.getLocationDetails(locationId)`
- `LocationSyncService.syncLocations(locationIds[])`
- `LocationSyncService.syncSingleLocation(locationId)`

**Triggers:** Manual via API; scheduled via background job.

---

### 3.2 Audit Scoring Module

**Purpose:** Compute location health scores and store audit results.

**Components:**

| Component | Responsibility |
|-----------|----------------|
| **AuditService** | Compute sub-scores, overall score, persist AuditScore, provide rationale and improvement suggestions |

**Sub-scores (0–100):**
- completeness (core info: hours, phone, website, address)
- category (primary + secondaries)
- service (coverage, descriptions)
- content (post cadence, recency)
- media (photo count, freshness)
- review (responsiveness, coverage)
- engagement (performance trend if available)
- attribute (completeness)

**Key Methods:**
- `AuditService.getLatestAudit(locationId)`
- `AuditService.getAuditHistory(locationId, options)`
- `AuditService.runAudit(locationId)` — compute and persist

**Triggers:** After sync; manual via API.

---

### 3.3 AI Recommendations Module

**Purpose:** Generate recommendations, drafts, summaries, and suggestions.

**Components:**

| Component | Responsibility |
|-----------|----------------|
| **AIRecommendationEngine** | Generate recommendations by type; produce drafts; extract themes; prioritize |
| **AI Provider** | Abstract interface; implementations: OpenAI, Anthropic |
| **Prompts** | Templates for category, service, description, post, review response, media |

**Recommendation types:** category, service, description, post, review_response, media, attribute

**Key Methods:**
- `AIRecommendationEngine.generateRecommendations(locationId)`
- `AIRecommendationEngine.generateReviewResponseDraft(reviewId)`
- `AIRecommendationEngine.generatePostDraft(locationId, topic?)`
- `AIRecommendationEngine.generatePostIdeas(locationId)`
- `AIRecommendationEngine.generateServiceSuggestions(locationId)`
- `AIRecommendationEngine.extractReviewThemes(locationId)`

---

### 3.4 Approvals Module

**Purpose:** Manage the approval workflow for recommendations, review drafts, and post drafts.

**Components:**

| Component | Responsibility |
|-----------|----------------|
| **ApprovalEngine** | Submit for approval, approve, reject; enforce role rules; create Approval records |

**Status flow:** new → drafted → needs_review → approved | rejected → (if approved) published

**Key Methods:**
- `ApprovalEngine.submitForApproval(recommendationId, userId)`
- `ApprovalEngine.approveRecommendation(recommendationId, userId)`
- `ApprovalEngine.rejectRecommendation(recommendationId, userId, notes?)`
- `ApprovalEngine.approveReviewDraft(draftId, userId)`
- `ApprovalEngine.approvePostDraft(postId, userId)`
- `ApprovalEngine.getPendingApprovals(locationId?, entityType?)`

**Role rules:** Admin, Strategist can approve; Specialist submits only (unless configured otherwise).

---

### 3.5 Publishing Module

**Purpose:** Publish approved changes to Google and log results.

**Components:**

| Component | Responsibility |
|-----------|----------------|
| **PublishingEngine** | Validate approval, call Google API, update local status, create changelog, handle errors |
| **GoogleIntegrationService** | Execute update calls (description, service, category, post, review response, etc.) |

**Key Methods:**
- `PublishingEngine.publishRecommendation(recommendationId, userId)`
- `PublishingEngine.publishBatch(recommendationIds[], userId)`
- `PublishingEngine.publishReviewResponse(draftId, userId)`
- `PublishingEngine.publishPost(postId, userId)`

**Flow:** Validate → call Google → update entity status → create ChangeLog → return result (success/failed).

---

### 3.6 Logging Module

**Purpose:** Record all published changes and support auditability.

**Components:**

| Component | Responsibility |
|-----------|----------------|
| **ChangelogService** | Create entries on publish; read/filter changelog; provide before/after diffs |

**ChangeLog fields:** locationId, entityType, entityId, actionType, previousValueJson, newValueJson, triggeredBy, recommendationId, approvedByUserId, publishedByUserId, publishedAt, publishResult, publishError

**Key Methods:**
- `ChangelogService.createEntry(params)` — called by PublishingEngine
- `ChangelogService.list(filters)` — list with pagination
- `ChangelogService.getById(id)` — single entry with full diff

**Triggers:** PublishingEngine calls `createEntry` after each successful or failed publish.

---

## 4. API Route File Structure (Next.js App Router)

```
src/app/api/
├── auth/
│   └── [...nextauth]/
│       └── route.ts
├── google/
│   └── connections/
│       ├── route.ts                    GET, POST
│       └── [id]/
│           ├── route.ts                DELETE
│           ├── status/
│           │   └── route.ts            GET
│           └── refresh/
│               └── route.ts            POST
├── accounts/
│   ├── route.ts                        GET
│   ├── [id]/
│   │   └── route.ts                    GET
│   └── sync/
│       └── route.ts                    POST
├── locations/
│   ├── route.ts                        GET
│   ├── sync/
│   │   └── route.ts                    POST
│   └── [id]/
│       ├── route.ts                    GET
│       ├── dashboard/
│       │   └── route.ts                GET
│       ├── sync/
│       │   ├── route.ts                POST
│       │   └── status/
│       │       └── route.ts            GET
│       ├── categories/
│       │   └── route.ts                GET
│       ├── attributes/
│       │   └── route.ts                GET
│       ├── services/
│       │   └── route.ts                GET
│       ├── description/
│       │   └── route.ts                GET
│       └── performance/
│           └── route.ts                GET
├── audit/
│   └── locations/
│       └── [id]/
│           ├── route.ts                GET
│           ├── history/
│           │   └── route.ts            GET
│           └── run/
│               └── route.ts            POST
├── recommendations/
│   ├── route.ts                        GET, POST
│   ├── generate/
│   │   └── route.ts                    POST
│   ├── publish-batch/
│   │   └── route.ts                    POST
│   └── [id]/
│       ├── route.ts                    GET, PATCH, DELETE
│       ├── submit/
│       │   └── route.ts                POST
│       ├── approve/
│       │   └── route.ts                POST
│       ├── reject/
│       │   └── route.ts                POST
│       └── publish/
│           └── route.ts                POST
├── approvals/
│   └── pending/
│       └── route.ts                    GET
├── reviews/
│   ├── route.ts                        GET
│   ├── themes/
│   │   └── route.ts                    GET
│   ├── [id]/
│   │   ├── route.ts                    GET
│   │   ├── draft/
│   │   │   └── route.ts                POST   (generate AI draft)
│   │   └── drafts/
│   │       └── route.ts                POST   (create manual draft)
│   └── drafts/
│       └── [id]/
│           ├── route.ts                PATCH
│           ├── approve/
│           │   └── route.ts            POST
│           ├── reject/
│           │   └── route.ts            POST
│           └── publish/
│               └── route.ts            POST
├── posts/
│   ├── route.ts                        GET, POST
│   ├── draft/
│   │   └── route.ts                    POST
│   ├── ideas/
│   │   └── route.ts                    GET
│   └── [id]/
│       ├── route.ts                    GET, PATCH
│       ├── approve/
│       │   └── route.ts                POST
│       ├── reject/
│       │   └── route.ts                POST
│       └── publish/
│           └── route.ts                POST
├── services/
│   ├── route.ts                        GET, POST
│   ├── suggestions/
│   │   └── route.ts                    POST
│   └── [id]/
│       └── route.ts                    GET, PATCH
├── changelog/
│   ├── route.ts                        GET
│   └── [id]/
│       └── route.ts                    GET
└── settings/
    ├── route.ts                        GET, PATCH
    └── users/
        ├── route.ts                    GET, POST
        └── [id]/
            └── route.ts                PATCH
```

---

## 5. Service Layer File Structure

```
src/services/
├── auth/
│   └── AuthService.ts
├── google/
│   ├── GoogleConnectionService.ts
│   ├── GoogleIntegrationService.ts
│   └── TokenManager.ts
├── locations/
│   ├── LocationService.ts
│   └── LocationSyncService.ts
├── accounts/
│   └── AccountService.ts
├── audit/
│   └── AuditService.ts
├── recommendations/
│   ├── RecommendationService.ts
│   ├── ApprovalEngine.ts
│   └── PublishingEngine.ts
├── ai/
│   ├── AIRecommendationEngine.ts
│   ├── providers/
│   │   ├── BaseProvider.ts
│   │   ├── OpenAIProvider.ts
│   │   └── AnthropicProvider.ts
│   └── prompts/
│       ├── category.ts
│       ├── service.ts
│       ├── description.ts
│       ├── post.ts
│       └── reviewResponse.ts
├── reviews/
│   └── ReviewService.ts
├── posts/
│   └── PostService.ts
├── services/
│   └── ServiceManager.ts
├── changelog/
│   └── ChangelogService.ts
├── settings/
│   ├── UserService.ts
│   └── SettingsService.ts
└── index.ts
```

---

## 6. Service Dependency Diagram

```
API Routes
    │
    ├── AuthService (session, roles)
    ├── GoogleConnectionService ──► TokenManager
    ├── GoogleIntegrationService ◄── TokenManager
    ├── LocationSyncService ──────► GoogleIntegrationService, AuditService
    ├── LocationService
    ├── AccountService
    ├── AuditService
    ├── RecommendationService
    ├── AIRecommendationEngine ───► AI Provider
    ├── ApprovalEngine ───────────► RecommendationService, ReviewService, PostService
    ├── PublishingEngine ─────────► GoogleIntegrationService, ChangelogService
    ├── ReviewService
    ├── PostService
    ├── ServiceManager
    ├── ChangelogService
    ├── UserService
    └── SettingsService
```
