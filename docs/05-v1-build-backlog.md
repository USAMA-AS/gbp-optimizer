# GBP Optimizer — V1 Prioritized Build Backlog

## Overview
This backlog is grouped by priority for MVP development. Each group should be completed before moving to the next. Dependencies are noted.

---

## Priority 0: Foundation (Must complete first)

### P0-1: Project Scaffold
- [ ] Initialize Next.js 14+ with TypeScript
- [ ] Configure Tailwind CSS
- [ ] Set up Prisma + PostgreSQL connection
- [ ] Create base folder structure (api, services, components)
- [ ] Environment config (.env.example, validation)

**Deliverable:** Runnable app shell, DB connection

---

### P0-2: Database Schema & Migrations
- [ ] Implement full Prisma schema (all entities from 02-database-schema)
- [ ] Create initial migration
- [ ] Seed script for development (optional test user)
- [ ] Add indexes per schema document

**Deliverable:** Migrated database, working Prisma client

---

### P0-3: Authentication Foundation
- [ ] NextAuth.js setup with credentials + Google provider
- [ ] Session middleware
- [ ] User entity and role enum (admin, strategist, specialist, viewer)
- [ ] Basic protected route wrapper
- [ ] Auth API routes (session, signin, signout)

**Deliverable:** User can sign in; session persists

---

### P0-4: Google OAuth & Connection
- [ ] Google OAuth flow for My Business API scopes
- [ ] GoogleConnection entity CRUD
- [ ] Token storage (encrypted or external secret store)
- [ ] Token refresh logic
- [ ] Connect/revoke connection API

**Deliverable:** User can connect Google account; tokens stored

---

## Priority 1: Core Data & Sync

### P1-1: Google Integration Module
- [ ] Abstract Google My Business API client (modular)
- [ ] Implement: listAccounts, listLocations
- [ ] Implement: getLocation details (categories, attributes, services, hours, etc.)
- [ ] Field mapping from Google response to internal schema
- [ ] Rate limiting and retry handling
- [ ] Error normalization

**Deliverable:** Can fetch accounts and location data from Google

---

### P1-2: Location Sync Service
- [ ] LocationSyncService: fetch and upsert BusinessAccount
- [ ] LocationSyncService: fetch and upsert Location, Category, Attribute
- [ ] LocationSyncService: fetch and upsert BusinessDescription, Service
- [ ] LocationSyncService: fetch Post, PhotoAsset, Review
- [ ] Sync API endpoints (manual trigger)
- [ ] Sync status and error storage
- [ ] Last sync timestamp update

**Deliverable:** Full profile sync from Google to local DB

---

### P1-3: Account & Location Picker Screen
- [ ] Accounts API (list for user)
- [ ] Locations API (list by account)
- [ ] Account & Location Picker UI
- [ ] Location selection state
- [ ] Sync trigger from UI
- [ ] Navigate to dashboard after selection

**Deliverable:** User can select locations and sync data

---

## Priority 2: Dashboard & Audit

### P2-1: Audit Engine
- [ ] AuditService: completeness score logic
- [ ] AuditService: category quality, service coverage, description, review responsiveness
- [ ] AuditService: content activity, media freshness, attribute completeness
- [ ] AuditService: overall weighted score
- [ ] AuditScore persistence
- [ ] Score rationale and improvement suggestions
- [ ] Trigger audit on sync completion

**Deliverable:** Computed audit scores per location

---

### P2-2: Location Dashboard
- [ ] Dashboard API (aggregate data: scores, counts)
- [ ] Overview card component
- [ ] Core Info Health module
- [ ] Services Health module
- [ ] Content Activity module (posts summary)
- [ ] Media Health module
- [ ] Review Center summary (unresponded count, avg rating)
- [ ] Performance Snapshot (if data available)
- [ ] Layout and navigation to child screens

**Deliverable:** Functional location dashboard

---

### P2-3: Performance Snapshot (if API supports)
- [ ] Fetch performance data from Google API
- [ ] PerformanceSnapshot entity persistence
- [ ] Display calls, clicks, directions, trends
- [ ] Before/after comparison (future)

**Deliverable:** Performance data on dashboard (or placeholder)

---

## Priority 3: Recommendations & AI

### P3-1: AI Provider Abstraction
- [ ] AI provider interface (generate, summarize, etc.)
- [ ] OpenAI provider implementation
- [ ] Anthropic provider (optional)
- [ ] Configurable model selection
- [ ] Prompt templates structure

**Deliverable:** Swappable AI backend

---

### P3-2: Recommendation Data Model & CRUD
- [ ] Recommendation entity CRUD
- [ ] Approval entity CRUD
- [ ] RecommendationService: list, filter, get by id
- [ ] Recommendation status workflow (new → drafted → needs_review → approved/rejected → published)

**Deliverable:** Recommendations can be stored and managed

---

### P3-3: AI Recommendation Engine
- [ ] Category optimization prompts and generation
- [ ] Service expansion prompts and generation
- [ ] Business description optimization prompts
- [ ] Post draft generation
- [ ] Review response draft generation
- [ ] Media recommendation generation
- [ ] Prioritization logic
- [ ] Generate recommendations API (queue or sync)

**Deliverable:** AI generates recommendations and drafts

---

### P3-4: Recommendations Board Screen
- [ ] Recommendations API (list, filter)
- [ ] Recommendations Board UI
- [ ] Edit draft flow
- [ ] Submit for approval
- [ ] Approve / Reject actions
- [ ] Role-based visibility of actions

**Deliverable:** Full recommendations workflow in UI

---

## Priority 4: Approval & Publishing

### P4-1: Approval Engine
- [ ] ApprovalEngine: submit, approve, reject
- [ ] Role-based approval rules (Admin, Strategist)
- [ ] Approval entity creation on approve/reject
- [ ] Recommendation status updates

**Deliverable:** Approval workflow enforced

---

### P4-2: Publishing Engine
- [ ] PublishingEngine: validate approved recommendation
- [ ] Google Integration: update methods per field type (description, service, category, etc.)
- [ ] Publish to Google for supported fields
- [ ] Handle API response (success, failed)
- [ ] Update local status (published, failed)
- [ ] Changelog entry creation
- [ ] Retry handling

**Deliverable:** Approved changes can be published to Google

---

### P4-3: Changelog
- [ ] ChangelogService: create entry on publish
- [ ] Changelog API (list, filter)
- [ ] Change Log screen UI
- [ ] Before/after diff display

**Deliverable:** Full changelog for published changes

---

## Priority 5: Reviews & Posts

### P5-1: Reviews Center
- [ ] Reviews API (list, filter, get)
- [ ] Review response draft CRUD
- [ ] AI review response generation
- [ ] Reviews Center screen
- [ ] Draft editor, approve, publish
- [ ] Recurring themes (optional)

**Deliverable:** Review management with AI drafts and publish

---

### P5-2: Posts Center
- [ ] Posts API (list, filter)
- [ ] Post draft CRUD
- [ ] AI post idea and draft generation
- [ ] Posts Center screen
- [ ] Draft queue, approve, publish
- [ ] Publish to Google Posts API

**Deliverable:** Post drafting and publishing

---

## Priority 6: Services & Polish

### P6-1: Services Manager
- [ ] Services API (list, create, update)
- [ ] AI service suggestions
- [ ] Services Manager screen
- [ ] Add suggested services as recommendations
- [ ] Service description drafts

**Deliverable:** Service management with AI suggestions

---

### P6-2: Settings
- [ ] User management API (Admin)
- [ ] User list, create, update role
- [ ] Settings screen (tabs)
- [ ] AI tone preference
- [ ] Sync preferences (optional)
- [ ] Approval rules config (optional)

**Deliverable:** Basic settings and user management

---

### P6-3: Background Jobs
- [ ] BullMQ + Redis setup
- [ ] Sync job (scheduled or on-demand)
- [ ] Token refresh job
- [ ] Recommendation generation job (optional async)
- [ ] Worker process configuration

**Deliverable:** Automated sync and maintenance

---

### P6-4: Error Handling & UX Polish
- [ ] Consistent API error responses
- [ ] Publish failure handling (retry, preserve draft)
- [ ] Loading states across screens
- [ ] Empty states
- [ ] Toast/notification for success/error
- [ ] Responsive layout check

**Deliverable:** Production-ready UX

---

## Summary: MVP Completion Criteria

V1 MVP is complete when:

1. User can connect Google and sync GBP locations
2. Location dashboard shows audit scores and health modules
3. AI generates recommendations (category, service, description, post, review response, media)
4. User can edit, approve, and publish recommendations
5. Reviews can be responded to with AI drafts and publish
6. Posts can be drafted and published
7. Services can be managed with AI suggestions
8. Changelog records all published changes
9. Settings allow user/role management (Admin)
10. Background sync runs reliably

---

## Suggested Sprint Mapping

| Sprint | Focus | Backlog Items |
|--------|-------|---------------|
| 1 | Foundation | P0-1 through P0-4 |
| 2 | Sync & Data | P1-1, P1-2, P1-3 |
| 3 | Dashboard | P2-1, P2-2, P2-3 |
| 4 | AI & Recommendations | P3-1 through P3-4 |
| 5 | Publish | P4-1, P4-2, P4-3 |
| 6 | Reviews & Posts | P5-1, P5-2 |
| 7 | Services & Polish | P6-1 through P6-4 |
