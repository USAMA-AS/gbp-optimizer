# GBP Optimizer V1 — MVP Build Order

Build order for implementation. Each phase must be complete before the next begins.

---

## Phase 1: Foundation

### Goal
Project scaffold, database, and internal auth. No Google or GBP features yet.

### Dependencies
- None

### Required Backend Work
- [ ] Next.js 14+ (App Router) + TypeScript + Tailwind
- [ ] Prisma + PostgreSQL: run schema from `docs/database/02-schema.sql` (or Prisma migration)
- [ ] Base folder structure: `app/`, `app/api/`, `services/`, `lib/`, `components/`
- [ ] Environment config: `.env.example`, validation (DB_URL, NEXTAUTH_SECRET, etc.)
- [ ] NextAuth.js: credentials and/or Google provider for **internal user sign-in** (not GMB scopes yet)
- [ ] Session middleware, protected route wrapper
- [ ] AuthService: session validation, role lookup
- [ ] API route: `GET /api/auth/session`

### Required Frontend Work
- [ ] Root layout with nav shell
- [ ] Login screen (sign-in form)
- [ ] Protected layout: redirect unauthenticated users to login
- [ ] Basic 404 / error handling

### Definition of Done
- User can sign in (credentials or Google)
- Session persists across requests
- Unauthenticated users cannot access protected routes
- Database is migrated and Prisma client works

---

## Phase 2: Google Auth + Sync

### Goal
Connect Google account for GBP, fetch accounts and locations, sync profile data into the app.

### Dependencies
- Phase 1 (auth, DB, project structure)

### Required Backend Work
- [ ] Google OAuth for My Business API scopes (separate from sign-in OAuth)
- [ ] GoogleConnectionService: CRUD `google_connections`, link OAuth callback
- [ ] TokenManager: token storage (encrypted or secret store), refresh logic
- [ ] GoogleIntegrationService: GMB API client
  - [ ] `listAccounts(connectionId)`
  - [ ] `listLocations(accountId)`
  - [ ] `getLocationDetails(locationId)` — categories, attributes, services, hours, description, posts, photos, reviews, performance
  - [ ] Field mapping to schema, rate limiting, retries, error normalization
- [ ] LocationSyncService: orchestrate sync
  - [ ] Upsert business_accounts, locations
  - [ ] Upsert categories, attributes, business_descriptions, services, posts, photo_assets, reviews, performance_snapshots
  - [ ] **Sync rules:** Never delete posts/services where `source='gbp_optimizer'` and `external_*_id IS NULL`
  - [ ] Set `locations.sync_status`, `last_synced_at`, `sync_error`
- [ ] API routes: `GET/POST/DELETE /api/google/connections`, `POST /api/accounts/sync`, `POST /api/locations/sync`, `POST /api/locations/[id]/sync`, `GET /api/locations/[id]/sync/status`
- [ ] API routes: `GET /api/accounts`, `GET /api/accounts/[id]`, `GET /api/locations` (with accountId filter)

### Required Frontend Work
- [ ] Connect Google button (initiates OAuth for GMB)
- [ ] Connection status / list of connected accounts
- [ ] Account & Location Picker screen
  - [ ] List business accounts
  - [ ] Expandable locations per account, multi-select
  - [ ] Sync selected / Sync single location buttons
  - [ ] Sync status feedback (loading, success, error)
  - [ ] Navigate to dashboard for selected location

### Definition of Done
- User can connect a Google account with GBP access
- User can fetch accounts and locations from Google
- User can sync one or more locations; profile data appears in DB
- Sync status and errors are visible
- User can navigate to location dashboard after selection

---

## Phase 3: Core Location Dashboard

### Goal
Display location health, audit scores, and module summaries. No recommendations or publish yet.

### Dependencies
- Phase 2 (locations exist, profile data synced)

### Required Backend Work
- [ ] AuditService: compute sub-scores (completeness, category, service, content, media, review, engagement, attribute)
- [ ] AuditService: weighted overall score (0–100), rationale in `notes_json`
- [ ] AuditService: `getLatestAudit`, `getAuditHistory`, `runAudit`
- [ ] Trigger `runAudit` after LocationSyncService completes sync
- [ ] LocationService: dashboard aggregates
- [ ] API route: `GET /api/locations/[id]/dashboard` — overview, latest audit, counts (services, unresponded reviews, draft posts), top recommendations placeholder, recent changelog placeholder
- [ ] API route: `GET /api/audit/locations/[id]`, `GET /api/audit/locations/[id]/history`, `POST /api/audit/locations/[id]/run`
- [ ] API routes: `GET /api/locations/[id]/categories`, `attributes`, `services`, `description`, `performance`

### Required Frontend Work
- [ ] Location Dashboard layout with location switcher
- [ ] Overview card: name, status, last sync, optimization score, completion %, pending count (0 until Phase 4)
- [ ] Core Info Health module
- [ ] Services Health module (count, coverage)
- [ ] Content Activity module (post cadence, draft count)
- [ ] Media Health module (photo count, freshness)
- [ ] Review Center summary (unresponded count, avg rating)
- [ ] Performance Snapshot (or placeholder)
- [ ] Recommendations Queue preview (empty state / "Coming next")
- [ ] Changelog preview (empty state)
- [ ] Primary nav: Dashboard, placeholder links for Recommendations, Reviews, Posts, Services, Changelog, Settings
- [ ] Sync button on dashboard

### Definition of Done
- Location dashboard shows audit scores and all health modules
- User can switch locations
- User can trigger sync and see updated data
- Audit runs automatically after sync

---

## Phase 4: Recommendations Engine

### Goal
AI-generated recommendations, CRUD, filters. Submit and approve/reject. No publish yet.

### Dependencies
- Phase 3 (dashboard, audit, locations with data)

### Required Backend Work
- [ ] AI provider interface (BaseProvider)
- [ ] OpenAI provider implementation
- [ ] AIRecommendationEngine: generate by type (category, service, description, post, review_response, media, attribute)
- [ ] AIRecommendationEngine: prioritization, deduplication
- [ ] RecommendationService: CRUD, list with filters (locationId, status, type, priority)
- [ ] ApprovalEngine: `submitForApproval`, `approve`, `reject` for recommendations
- [ ] ApprovalEngine: role checks (Admin, Strategist can approve)
- [ ] BullMQ + Redis: `recommendations` queue
- [ ] API routes: `GET/POST /api/recommendations`, `GET/PATCH/DELETE /api/recommendations/[id]`, `POST /api/recommendations/generate`, `POST /api/recommendations/[id]/submit`, `approve`, `reject`
- [ ] API route: `GET /api/approvals/pending` (recommendations only for now)

### Required Frontend Work
- [ ] Recommendations Board screen
  - [ ] Filters: status, type, priority
  - [ ] Recommendation cards: title, summary, rationale, current vs proposed, status badge
  - [ ] Detail view / modal for full content
  - [ ] Edit draft (inline or modal)
  - [ ] Generate Recommendations button
  - [ ] Submit for Approval button
  - [ ] Approve / Reject buttons (role-gated)
- [ ] Update dashboard: pending recommendations count, top items preview
- [ ] Nav link to Recommendations active

### Definition of Done
- User can generate AI recommendations for a location
- User can view, filter, edit recommendations
- User can submit for approval and approve/reject (per role)
- Pending count on dashboard is accurate

---

## Phase 5: Approvals + Publishing

### Goal
Publish approved recommendations to Google and log results. Approval flow complete for recommendations.

### Dependencies
- Phase 4 (recommendations, ApprovalEngine)

### Required Backend Work
- [ ] PublishingEngine: `publishRecommendation`, `publishBatch`
- [ ] PublishingEngine: validate approval, call GoogleIntegrationService per `target_entity_type`
- [ ] GoogleIntegrationService: update methods for description, service, category, attribute, hours, contact (as supported by GMB API)
- [ ] PublishingEngine: handle success/failure, set `recommendation.status` to published/failed, preserve draft on failure
- [ ] ChangelogService: `createEntry` — called by PublishingEngine on every publish attempt
- [ ] ChangelogService: `list`, `getById`
- [ ] API routes: `POST /api/recommendations/[id]/publish`, `POST /api/recommendations/publish-batch`
- [ ] API route: `GET /api/changelog` (minimal for now — used by dashboard and Phase 7)

### Required Frontend Work
- [ ] Publish button on approved recommendations
- [ ] Batch publish for multiple approved items
- [ ] Publish success/error feedback (toast or inline)
- [ ] Retry on failed publish
- [ ] Update recommendation status to published/failed in UI

### Definition of Done
- User can publish approved recommendations to Google
- Success and failure are handled; draft preserved on failure
- Changelog entries are created for each publish (success or failed)
- Batch publish works

---

## Phase 6: Reviews / Posts / Services Modules

### Goal
Full workflows for reviews, posts, and services: AI drafts, approval, publish.

### Dependencies
- Phase 5 (PublishingEngine, ChangelogService)

### Required Backend Work

**Reviews**
- [ ] ReviewService: CRUD reviews, drafts
- [ ] AIRecommendationEngine: `generateReviewResponseDraft`, `extractReviewThemes`
- [ ] ApprovalEngine: submit, approve, reject for review_response_drafts
- [ ] PublishingEngine: `publishReviewResponse` — call GMB, update review, create changelog
- [ ] API routes: `GET /api/reviews`, `GET /api/reviews/[id]`, `POST /api/reviews/[id]/draft`, `POST /api/reviews/[id]/drafts`, `PATCH /api/reviews/drafts/[id]`, submit/approve/reject/publish

**Posts**
- [ ] PostService: CRUD posts
- [ ] AIRecommendationEngine: `generatePostDraft`, `generatePostIdeas`
- [ ] ApprovalEngine: submit, approve, reject for posts (publish_status)
- [ ] PublishingEngine: `publishPost` — call GMB, update post, create changelog
- [ ] API routes: `GET/POST /api/posts`, `GET/PATCH /api/posts/[id]`, `POST /api/posts/draft`, `GET /api/posts/ideas`, submit/approve/reject/publish

**Services**
- [ ] ServiceManager: CRUD services
- [ ] AIRecommendationEngine: `generateServiceSuggestions`
- [ ] API route: add service as recommendation (creates Recommendation, links to Service)
- [ ] API routes: `GET /api/services`, `GET /api/services/[id]`, `POST /api/services/suggestions`, `POST /api/services`, `PATCH /api/services/[id]`
- [ ] PublishingEngine: already supports service via recommendations

**Approvals**
- [ ] `GET /api/approvals/pending`: include review_response_drafts (status=needs_review) and posts (publish_status=needs_review)

### Required Frontend Work

**Reviews Center**
- [ ] Reviews Center screen: list, tabs (All / Unresponded / Responded)
- [ ] Review cards, draft editor, Generate Draft, Submit, Approve, Reject, Publish
- [ ] Recurring themes summary (optional)

**Posts Center**
- [ ] Posts Center screen: tabs (Drafts / Published / Ideas)
- [ ] Post cards, draft editor, Generate Draft, Generate Ideas, Submit, Approve, Reject, Publish

**Services Manager**
- [ ] Services Manager screen: current services list, AI suggestions panel
- [ ] Generate Suggestions, Add as recommendation, Edit service

**Approvals**
- [ ] Approvals screen (or filtered view): list items from recommendations, review drafts, posts
- [ ] Approve/Reject from approvals view

**Dashboard**
- [ ] Update Review Center summary: link to Reviews Center
- [ ] Update Content Activity: link to Posts Center
- [ ] Update Services Health: link to Services Manager

### Definition of Done
- Reviews: AI draft, edit, submit, approve, publish to Google
- Posts: AI draft/ideas, edit, submit, approve, publish to Google
- Services: AI suggestions, add as recommendation, approve via Recommendations, publish
- Approvals screen shows all entity types
- All publish paths create changelog entries

---

## Phase 7: Changelog + Polish

### Goal
Changelog UI, settings, background jobs, UX polish, production readiness.

### Dependencies
- Phase 6 (all publish flows create changelog)

### Required Backend Work
- [ ] Changelog API: `GET /api/changelog` with filters (locationId, entityType, date range, userId)
- [ ] Changelog API: `GET /api/changelog/[id]` with full diff
- [ ] BullMQ: `sync` queue, `maintenance` queue
- [ ] Sync job: `sync:locations` — triggered by API or cron
- [ ] Maintenance job: `maintenance:refresh-tokens` — cron (e.g. hourly)
- [ ] Optional: `recommendations:generate` as background job (if not already)
- [ ] UserService: list, create, update users (Admin)
- [ ] SettingsService: read/update org settings (AI tone, sync frequency)
- [ ] API routes: `GET/PATCH /api/settings`, `GET/POST /api/settings/users`, `PATCH /api/settings/users/[id]`
- [ ] Consistent error responses, validation

### Required Frontend Work

**Changelog**
- [ ] Changelog screen: filters (entity type, date, user), list, expandable diff view

**Settings**
- [ ] Settings screen: users tab (Admin), AI tone, sync preferences
- [ ] User management: list, add user, assign role

**Polish**
- [ ] Loading states across screens
- [ ] Empty states
- [ ] Toast/notification for success/error
- [ ] Responsive layout check
- [ ] Error boundaries, 404 handling
- [ ] Location switcher in header (if not already)

### Definition of Done
- Changelog screen shows all published changes with filters and diff
- Settings: Admin can manage users and roles
- Background sync runs (manual or scheduled)
- Token refresh runs proactively
- UX is consistent, errors are handled, app feels production-ready

---

## Phase Summary

| Phase | Focus | Est. Sprints |
|-------|-------|--------------|
| 1 | Foundation | 1 |
| 2 | Google Auth + Sync | 1–2 |
| 3 | Core Location Dashboard | 1 |
| 4 | Recommendations Engine | 1–2 |
| 5 | Approvals + Publishing | 1 |
| 6 | Reviews / Posts / Services | 1–2 |
| 7 | Changelog + Polish | 1 |

**Total:** ~7–9 sprints for full V1 MVP.

---

## MVP Completion Checklist

- [ ] Phase 1: User can sign in
- [ ] Phase 2: User can connect Google and sync locations
- [ ] Phase 3: Dashboard shows audit scores and health
- [ ] Phase 4: AI recommendations; edit, approve, reject
- [ ] Phase 5: Publish recommendations to Google; changelog created
- [ ] Phase 6: Reviews, posts, services: full draft → approve → publish
- [ ] Phase 7: Changelog UI; settings; background jobs; polish
