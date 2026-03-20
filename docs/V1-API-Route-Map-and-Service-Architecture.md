# GBP Optimizer V1 — API Route Map & Service Layer Architecture

**Based on:** Finalized PostgreSQL schema (post–critical review)  
**Status:** Implementation-ready specification. No application code included.

---

## 1. Route Groups Overview

| Group | Prefix | Purpose |
|-------|--------|---------|
| Auth | `/api/auth` | Session, sign-in, OAuth callback |
| Google | `/api/google` | Connection management, token status |
| Accounts | `/api/accounts` | Business accounts, account sync |
| Locations | `/api/locations` | Locations, sync, dashboard, profile data |
| Audit | `/api/audit` | Audit scores, history |
| Recommendations | `/api/recommendations` | CRUD, generate, submit, approve, reject, publish |
| Approvals | `/api/approvals` | Pending approvals (cross-entity) |
| Reviews | `/api/reviews` | Reviews, drafts, themes |
| Posts | `/api/posts` | Posts, drafts, ideas |
| Services | `/api/services` | Services, AI suggestions |
| Changelog | `/api/changelog` | Change history |
| Settings | `/api/settings` | Users, org settings |

---

## 2. REST Endpoints (Full Map)

### 2.1 Auth Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/auth/session` | — | `{ user, expires }` | Current session |
| POST | `/api/auth/signin` | `{ email?, password?, provider? }` | Redirect / session | Sign in |
| POST | `/api/auth/signout` | — | Redirect | Sign out |
| GET | `/api/auth/callback/google` | Query: `code`, `state` | Redirect | OAuth callback |

**Implementation:** NextAuth.js. No custom routes unless extending.

---

### 2.2 Google Connection Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/google/connections` | — | `{ data: GoogleConnection[] }` | List user's connections |
| POST | `/api/google/connections` | — | `{ redirectUrl }` | Initiate OAuth link |
| DELETE | `/api/google/connections/[id]` | — | `204` | Revoke connection |
| GET | `/api/google/connections/[id]/status` | — | `{ valid, expiresAt, scopes }` | Token status |
| POST | `/api/google/connections/[id]/refresh` | — | `{ valid }` | Force refresh |

**Schema:** `google_connections`, `users`

---

### 2.3 Accounts Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/accounts` | Query: `connectionId?` | `{ data: BusinessAccount[] }` | List accounts for user's connections |
| GET | `/api/accounts/[id]` | — | `{ data: BusinessAccount, locations: Location[] }` | Account + locations |
| POST | `/api/accounts/sync` | `{ connectionId }` | `{ data: { accountsAdded, accountsUpdated } }` | Fetch accounts from Google |

**Schema:** `business_accounts`, `locations`, `google_connections`

---

### 2.4 Locations Group (Sync)

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| POST | `/api/locations/sync` | `{ locationIds: UUID[] }` | `{ data: { jobId?, started, locationIds } }` | Queue sync job |
| POST | `/api/locations/[id]/sync` | — | `{ data: { jobId?, started } }` | Queue single-location sync |
| GET | `/api/locations/[id]/sync/status` | — | `{ lastSyncedAt, status, error? }` | Sync status |

**Schema:** `locations` (last_synced_at, sync_status, sync_error)

---

### 2.5 Locations Group (Dashboard & Profile)

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/locations` | Query: `accountId?`, `page?`, `limit?` | `{ data: Location[], meta }` | List locations |
| GET | `/api/locations/[id]` | — | `{ data: Location }` | Full location |
| GET | `/api/locations/[id]/dashboard` | — | `{ data: DashboardPayload }` | Dashboard aggregates |
| GET | `/api/locations/[id]/categories` | — | `{ data: Category[] }` | Categories |
| GET | `/api/locations/[id]/attributes` | — | `{ data: Attribute[] }` | Attributes |
| GET | `/api/locations/[id]/services` | Query: `status?` | `{ data: Service[] }` | Services |
| GET | `/api/locations/[id]/description` | — | `{ data: BusinessDescription }` | Description |
| GET | `/api/locations/[id]/performance` | Query: `startDate?`, `endDate?` | `{ data: PerformanceSnapshot[] }` | Performance |

**Dashboard payload shape:**
```
{
  overview: { name, status, lastSyncedAt, optimizationScore, completionPct, pendingCount },
  latestAudit: AuditScore | null,
  servicesCount: number,
  unrespondedReviewsCount: number,
  draftPostsCount: number,
  topRecommendations: Recommendation[],
  recentChanges: ChangeLog[]
}
```

---

### 2.6 Audit Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/audit/locations/[id]` | — | `{ data: AuditScore }` | Latest audit |
| GET | `/api/audit/locations/[id]/history` | Query: `limit?`, `offset?` | `{ data: AuditScore[], meta }` | Audit history |
| POST | `/api/audit/locations/[id]/run` | — | `{ data: AuditScore }` | Trigger audit |

**Schema:** `audit_scores`

---

### 2.7 Recommendations Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/recommendations` | Query: `locationId`, `status?`, `type?`, `priority?`, `page?`, `limit?` | `{ data: Recommendation[], meta }` | List |
| GET | `/api/recommendations/[id]` | — | `{ data: Recommendation }` | Single |
| POST | `/api/recommendations` | `{ locationId, type, priority, title, summary?, rationale?, proposedValueJson?, ... }` | `{ data: Recommendation }` | Create manual |
| POST | `/api/recommendations/generate` | `{ locationId }` | `{ data: { jobId?, count } }` | Queue AI generation |
| PATCH | `/api/recommendations/[id]` | `{ title?, summary?, proposedValueJson?, priority? }` | `{ data: Recommendation }` | Edit draft |
| DELETE | `/api/recommendations/[id]` | — | `204` | Delete |
| POST | `/api/recommendations/[id]/submit` | — | `{ data: Recommendation }` | Submit for approval |
| POST | `/api/recommendations/[id]/approve` | `{ notes? }` | `{ data: Recommendation }` | Approve |
| POST | `/api/recommendations/[id]/reject` | `{ notes }` | `{ data: Recommendation }` | Reject |
| POST | `/api/recommendations/[id]/publish` | — | `{ data: { success, changeLogId?, error? } }` | Publish |
| POST | `/api/recommendations/publish-batch` | `{ recommendationIds: UUID[] }` | `{ data: { results: { id, success, error? }[] } }` | Batch publish |

**Schema:** `recommendations`, `approvals`, `change_log`

---

### 2.8 Approvals Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/approvals/pending` | Query: `locationId?`, `entityType?` | `{ data: PendingApproval[] }` | Items awaiting approval |

**PendingApproval shape:** Union of `{ entityType: 'recommendation', entity: Recommendation }`, `{ entityType: 'review_draft', entity: ReviewResponseDraft, review: Review }`, `{ entityType: 'post', entity: Post }`.

---

### 2.9 Reviews Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/reviews` | Query: `locationId`, `responseStatus?`, `page?`, `limit?` | `{ data: Review[], meta }` | List |
| GET | `/api/reviews/[id]` | — | `{ data: Review, drafts: ReviewResponseDraft[] }` | Review + drafts |
| POST | `/api/reviews/[id]/draft` | — | `{ data: ReviewResponseDraft }` | Generate AI draft |
| POST | `/api/reviews/[id]/drafts` | `{ draftText, tone? }` | `{ data: ReviewResponseDraft }` | Create manual draft |
| PATCH | `/api/reviews/drafts/[id]` | `{ draftText?, tone? }` | `{ data: ReviewResponseDraft }` | Update draft |
| POST | `/api/reviews/drafts/[id]/submit` | — | `{ data: ReviewResponseDraft }` | Submit for approval |
| POST | `/api/reviews/drafts/[id]/approve` | — | `{ data: ReviewResponseDraft }` | Approve |
| POST | `/api/reviews/drafts/[id]/reject` | `{ notes? }` | `{ data: ReviewResponseDraft }` | Reject |
| POST | `/api/reviews/drafts/[id]/publish` | — | `{ data: { success, changeLogId?, error? } }` | Publish |
| GET | `/api/reviews/themes` | Query: `locationId` | `{ data: { themes: string[], counts: Record<string,number> } }` | Recurring themes |

**Schema:** `reviews`, `review_response_drafts`, `change_log`

---

### 2.10 Posts Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/posts` | Query: `locationId`, `publishStatus?`, `page?`, `limit?` | `{ data: Post[], meta }` | List |
| GET | `/api/posts/[id]` | — | `{ data: Post }` | Single |
| POST | `/api/posts` | `{ locationId, postType?, title?, body?, ctaType?, ctaUrl?, mediaJson? }` | `{ data: Post }` | Create draft |
| POST | `/api/posts/draft` | `{ locationId, topic? }` | `{ data: Post }` | Generate AI draft |
| PATCH | `/api/posts/[id]` | `{ title?, body?, ctaType?, ctaUrl?, mediaJson? }` | `{ data: Post }` | Update draft |
| POST | `/api/posts/[id]/submit` | — | `{ data: Post }` | Submit for approval |
| POST | `/api/posts/[id]/approve` | — | `{ data: Post }` | Approve |
| POST | `/api/posts/[id]/reject` | `{ notes? }` | `{ data: Post }` | Reject |
| POST | `/api/posts/[id]/publish` | — | `{ data: { success, changeLogId?, error? } }` | Publish |
| GET | `/api/posts/ideas` | Query: `locationId` | `{ data: { ideas: { topic, suggestedCta }[] } }` | Post ideas |

**Schema:** `posts`, `change_log`. Posts use `publish_status`: draft | needs_review | approved | published | failed.

---

### 2.11 Services Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/services` | Query: `locationId`, `status?` | `{ data: Service[] }` | List |
| GET | `/api/services/[id]` | — | `{ data: Service }` | Single |
| POST | `/api/services/suggestions` | `{ locationId }` | `{ data: { suggestions: ServiceSuggestion[] } }` | AI suggestions |
| POST | `/api/services` | `{ locationId, serviceName, description?, categoryGroup? }` | `{ data: Recommendation }` | Add as recommendation |
| PATCH | `/api/services/[id]` | `{ serviceName?, description?, status?, displayOrder? }` | `{ data: Service }` | Update service |

**Schema:** `services`, `recommendations`

---

### 2.12 Changelog Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/changelog` | Query: `locationId?`, `entityType?`, `startDate?`, `endDate?`, `userId?`, `page?`, `limit?` | `{ data: ChangeLog[], meta }` | List |
| GET | `/api/changelog/[id]` | — | `{ data: ChangeLog }` | Single with full diff |

**Schema:** `change_log`

---

### 2.13 Settings Group

| Method | Route | Request | Response | Purpose |
|--------|-------|---------|----------|---------|
| GET | `/api/settings` | — | `{ data: Settings }` | Org settings |
| PATCH | `/api/settings` | `{ aiTone?, syncFrequency? }` | `{ data: Settings }` | Update (Admin) |
| GET | `/api/settings/users` | — | `{ data: User[] }` | List users (Admin) |
| POST | `/api/settings/users` | `{ email, name, role }` | `{ data: User }` | Create user (Admin) |
| PATCH | `/api/settings/users/[id]` | `{ name?, role? }` | `{ data: User }` | Update user (Admin) |

---

## 3. Service Responsibilities

### 3.1 AuthService
- Validate session, return user + role
- Check role for route access (admin, strategist, specialist, viewer)
- **Tables:** `users`

### 3.2 GoogleConnectionService
- CRUD `google_connections`
- Initiate OAuth, handle callback, store token refs
- **Tables:** `google_connections`

### 3.3 TokenManager
- Resolve `access_token` from `access_token_reference`
- Refresh token before expiry
- **Tables:** `google_connections` (token fields)

### 3.4 GoogleIntegrationService
- GMB API client: `listAccounts`, `listLocations`, `getLocation`
- Publish: update description, service, category, post, review response
- Rate limiting, retries, error normalization
- **Tables:** Read-only from API; writes via other services

### 3.5 LocationSyncService
- Orchestrate sync: call GoogleIntegrationService, map to schema, upsert
- **Sync rules (from schema review):** Never delete `posts` or `services` where `source='gbp_optimizer'` and `external_*_id IS NULL`
- Upsert by `external_*_id`; set `locations.sync_status`, `last_synced_at`, `sync_error`
- Trigger `AuditService.runAudit` after sync
- **Tables:** `business_accounts`, `locations`, `categories`, `attributes`, `business_descriptions`, `services`, `posts`, `photo_assets`, `reviews`, `performance_snapshots`

### 3.6 AccountService
- List accounts for user's connections; account + locations
- **Tables:** `business_accounts`, `locations`, `google_connections`

### 3.7 LocationService
- Read locations, dashboard aggregates
- **Tables:** `locations`, `audit_scores`, `recommendations`, `reviews`, `posts`, `change_log`

### 3.8 AuditService
- Compute sub-scores, overall score, persist `audit_scores`
- **Tables:** `audit_scores`, plus read from location profile tables

### 3.9 RecommendationService
- CRUD recommendations; list with filters
- **Tables:** `recommendations`

### 3.10 AIRecommendationEngine
- Generate recommendations by type; review draft; post draft; post ideas; service suggestions; review themes
- **Tables:** Writes to `recommendations`, `review_response_drafts`, `posts`; reads from location data

### 3.11 ApprovalEngine
- `submitForApproval`, `approve`, `reject` for recommendations, review drafts, posts
- Enforce role rules (Admin, Strategist can approve)
- Update `recommendation_status`, `draft_status`, `publish_status`; create `approvals` rows for recommendations; set `approved_by_user_id`, `approved_at`, etc. on posts/drafts
- `getPendingApprovals`: union of recommendations (status=needs_review), review_response_drafts (status=needs_review), posts (publish_status=needs_review)
- **Tables:** `recommendations`, `approvals`, `review_response_drafts`, `posts`

### 3.12 PublishingEngine
- Validate entity is approved; call GoogleIntegrationService; update local status; create `change_log` via ChangelogService
- Handle failures: set status=failed, preserve draft, store error
- **Tables:** `change_log`, plus updates to `recommendations`, `review_response_drafts`, `posts`, `reviews`, `services`, `business_descriptions`, `categories`

### 3.13 ChangelogService
- `createEntry(params)` — called by PublishingEngine
- `list(filters)`, `getById(id)`
- **Tables:** `change_log`

### 3.14 ReviewService
- CRUD reviews, drafts
- **Tables:** `reviews`, `review_response_drafts`

### 3.15 PostService
- CRUD posts
- **Tables:** `posts`

### 3.16 ServiceManager
- CRUD services; add service as recommendation
- **Tables:** `services`, `recommendations`

### 3.17 UserService
- CRUD users (Admin)
- **Tables:** `users`

### 3.18 SettingsService
- Read/update org settings (stored in config or `settings` table if added)
- **Tables:** TBD (config or future `settings` table)

---

## 4. Background Jobs

### 4.1 Job Queue (BullMQ + Redis)

| Queue | Purpose |
|-------|---------|
| `sync` | Location sync jobs |
| `recommendations` | AI recommendation generation |
| `maintenance` | Token refresh, cleanup |

### 4.2 Sync Jobs

| Job | Trigger | Handler | Input | Output |
|-----|---------|---------|-------|--------|
| `sync:locations` | POST `/api/locations/sync`, POST `/api/locations/[id]/sync` | LocationSyncService.syncLocations | `{ locationIds: UUID[] }` | — |
| `sync:accounts` | POST `/api/accounts/sync` | LocationSyncService.syncAccounts | `{ connectionId }` | — |

**Sync job flow:**
1. Set `locations.sync_status = 'in_progress'`
2. For each location: fetch from Google, upsert (respect sync rules)
3. Set `sync_status`, `last_synced_at`, `sync_error`
4. Trigger `audit:run` for each location

### 4.3 Recommendation Generation Jobs

| Job | Trigger | Handler | Input | Output |
|-----|---------|---------|-------|--------|
| `recommendations:generate` | POST `/api/recommendations/generate` | AIRecommendationEngine.generateRecommendations | `{ locationId }` | Inserts into `recommendations` |

**Generation job flow:**
1. Load location + profile data
2. For each recommendation type (category, service, description, post, review_response, media, attribute): call AI, parse, insert recommendations
3. Deduplicate, prioritize

### 4.4 Maintenance Jobs

| Job | Trigger | Handler | Purpose |
|-----|---------|---------|---------|
| `maintenance:refresh-tokens` | Cron (e.g. hourly) | TokenManager.refreshExpiring | Refresh tokens before expiry |

---

## 5. Approval and Publish Flow Services

### 5.1 Approval Flow (All Entity Types)

```
draft/editing → submit → needs_review → [approve | reject]
                                            ↓
                                    (if approve) approved
                                            ↓
                                    publish → published/failed
```

### 5.2 Entity-Specific State Fields

| Entity | Status Field | Values |
|--------|--------------|--------|
| Recommendation | `recommendation_status` | new, drafted, needs_review, approved, rejected, published, failed |
| ReviewResponseDraft | `draft_status` | draft, needs_review, approved, published |
| Post | `publish_status` | draft, needs_review, approved, published, failed |

### 5.3 ApprovalEngine Method Map

| Method | Entity | Actions |
|--------|--------|---------|
| `submitForApproval(recommendationId)` | Recommendation | status → needs_review |
| `submitForApproval(draftId)` | ReviewResponseDraft | status → needs_review |
| `submitForApproval(postId)` | Post | publish_status → needs_review |
| `approveRecommendation(id)` | Recommendation | status → approved; create Approval row |
| `approveReviewDraft(id)` | ReviewResponseDraft | status → approved; set approved_by_user_id, approved_at |
| `approvePost(id)` | Post | publish_status → approved; set approved_by_user_id, approved_at |
| `reject*` | Any | status → rejected; set rejected_by_user_id, rejected_at, rejection_notes |

### 5.4 PublishingEngine Method Map

| Method | Entity | Google API | Local Updates | Changelog |
|--------|--------|------------|---------------|-----------|
| `publishRecommendation(id)` | Recommendation | By target_entity_type: update description/service/category/etc. | recommendation.status → published; target entity | createEntry |
| `publishReviewResponse(draftId)` | ReviewResponseDraft | Respond to review | review.response_text, response_status; draft.status → published | createEntry |
| `publishPost(postId)` | Post | Create post | post.publish_status → published; external_post_id; published_at | createEntry |

### 5.5 ChangelogService.createEntry Params

```
{
  locationId,
  entityType: changelog_entity_type,
  entityId?,
  actionType: create | update | delete,
  previousValueJson?,
  newValueJson?,
  triggeredBy: recommendation | manual,
  recommendationId?,
  approvedByUserId?,
  publishedByUserId,
  publishedAt,
  publishResult: success | failed | pending | partially_applied,
  publishError?
}
```

---

## 6. Route → Service Mapping

| Route Group | Primary Services |
|-------------|------------------|
| Auth | NextAuth, AuthService |
| Google | GoogleConnectionService, GoogleIntegrationService, TokenManager |
| Accounts | AccountService, LocationSyncService |
| Locations (sync) | LocationSyncService |
| Locations (data) | LocationService, AccountService, AuditService, ChangelogService, RecommendationService |
| Audit | AuditService |
| Recommendations | RecommendationService, AIRecommendationEngine, ApprovalEngine, PublishingEngine |
| Approvals | ApprovalEngine, RecommendationService, ReviewService, PostService |
| Reviews | ReviewService, AIRecommendationEngine, ApprovalEngine, PublishingEngine |
| Posts | PostService, AIRecommendationEngine, ApprovalEngine, PublishingEngine |
| Services | ServiceManager, AIRecommendationEngine, RecommendationService |
| Changelog | ChangelogService |
| Settings | UserService, SettingsService |

---

## 7. File Structure (Implementation Reference)

```
src/
├── app/api/                    # Next.js App Router routes
│   ├── auth/[...nextauth]/
│   ├── google/connections/
│   ├── accounts/
│   ├── locations/
│   ├── audit/locations/[id]/
│   ├── recommendations/
│   ├── approvals/pending/
│   ├── reviews/
│   ├── posts/
│   ├── services/
│   ├── changelog/
│   └── settings/
├── services/
│   ├── auth/
│   ├── google/
│   ├── locations/
│   ├── accounts/
│   ├── audit/
│   ├── recommendations/
│   ├── ai/
│   ├── reviews/
│   ├── posts/
│   ├── services/
│   ├── changelog/
│   └── settings/
├── jobs/                       # BullMQ job handlers
│   ├── sync/
│   │   └── syncLocations.ts
│   ├── recommendations/
│   │   └── generateRecommendations.ts
│   └── maintenance/
│       └── refreshTokens.ts
├── lib/
│   ├── db.ts                   # Prisma client
│   ├── queue.ts                # BullMQ queues
│   └── errors.ts
└── middleware.ts               # Auth, RBAC
```

---

## 8. Error and Response Conventions

### Success
```json
{ "data": { ... }, "meta": { "total": 10, "page": 1, "limit": 20 } }
```

### Error
```json
{ "error": { "code": "UNAUTHORIZED", "message": "..." } }
```

### Pagination
- Query: `page` (1-based), `limit` (default 20, max 100)
- Meta: `total`, `page`, `limit`, `totalPages`
