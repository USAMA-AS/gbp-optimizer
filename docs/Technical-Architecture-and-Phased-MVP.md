# GBP Optimizer — Technical Architecture & Phased MVP Backlog

**Source:** Functional Spec (GBP Optimizer V1)

This document distills the functional spec into a technical architecture and a phased MVP build plan. Scope is limited to Google Business Profile optimization only.

---

# Part 1: Technical Architecture

## 1.1 Product Summary

GBP Optimizer is an internal AI-assisted tool that helps marketing teams audit, organize, improve, and manage Google Business Profile listings. The workflow: **Connect → Sync → Audit → Recommend → Approve → Publish → Log**.

**Core principles:** AI assists, humans approve; centralized dashboard; recommendations actionable and prioritized; no blind auto-publish; every change logged; operator-console UX.

---

## 1.2 System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│  CLIENT          Next.js / React Admin (Dashboard, Recommendations,     │
│                  Reviews, Posts, Settings)                                │
└─────────────────────────────────────────────────────────────────────────┘
                                      │
┌─────────────────────────────────────────────────────────────────────────┐
│  API             Next.js API Routes • Auth middleware • RBAC             │
└─────────────────────────────────────────────────────────────────────────┘
                                      │
┌─────────────────────────────────────────────────────────────────────────┐
│  SERVICES        Auth | Google Integration | Location Sync | Audit       │
│                  AI Engine | Approval | Publishing | Changelog           │
└─────────────────────────────────────────────────────────────────────────┘
                                      │
┌─────────────────────────────────────────────────────────────────────────┐
│  DATA            PostgreSQL (Prisma) | Redis (BullMQ) | Google API      │
│                  AI Provider (OpenAI/Anthropic)                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 1.3 Technology Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Frontend | Next.js 14+ (App Router), React, Tailwind | Admin UI, SSR |
| Backend | Node.js, TypeScript | API and services |
| Database | PostgreSQL | Primary store |
| ORM | Prisma | Schema, migrations, queries |
| Auth | NextAuth.js + Google OAuth | User auth + GBP linking |
| Queue | BullMQ + Redis | Sync, recommendations, token refresh |
| AI | Provider-agnostic (OpenAI/Anthropic) | Swappable |
| Hosting | Vercel / Railway / similar | App, workers, DB |

---

## 1.4 Architectural Modules

| Module | Responsibility |
|--------|----------------|
| **Auth** | Sign-in, session, Google OAuth, RBAC (Admin, Strategist, Specialist, Viewer) |
| **Google Integration** | OAuth tokens, GMB API client, field mapping, rate limiting, publish calls |
| **Location Sync** | Trigger sync, normalize profile data, upsert to DB, store sync status |
| **Audit Engine** | Compute sub-scores and overall score, persist AuditScore, rationale |
| **AI Recommendation Engine** | Generate recommendations and drafts; provider-agnostic, configurable prompts |
| **Approval Engine** | Status lifecycle, role rules, Approval records |
| **Publishing Engine** | Validate, call Google, update status, create ChangeLog, handle failures |
| **Changelog** | Record changes, before/after, activity history |

---

## 1.5 Security

- **Auth:** NextAuth session; Google OAuth for GBP; tokens encrypted or in secret store
- **AuthZ:** All routes authenticated; role checks on approve/publish/settings; location-scoped access
- **Data:** Tokens not returned to client; minimal PII in logs

---

## 1.6 Background Jobs

| Job | Trigger | Module |
|-----|---------|--------|
| Location Sync | Manual, scheduled | Location Sync |
| Audit Refresh | Post-sync | Audit Engine |
| Recommendation Generation | Post-sync, manual | AI Engine |
| Token Refresh | Proactive | Google Integration |

Queues: `sync`, `recommendations`, `maintenance`. Redis-backed BullMQ.

---

## 1.7 V1 Scope

**In scope:** GBP optimization only — sync, audit, recommendations, approval, publish, reviews, posts, services, changelog.

**Out of scope (V2+):** Website/blog, citations, rank tracking, competitor scraping, multi-platform reputation.

---

# Part 2: Phased MVP Backlog

Each phase builds on the previous. Phase deliverables must be complete before moving on.

---

## Phase 1: Foundation
**Goal:** Auth, DB, Google connection, and runnable app.

| ID | Task | Deliverable |
|----|------|-------------|
| 1.1 | Next.js 14+ + TypeScript + Tailwind + Prisma | Project scaffold |
| 1.2 | Full Prisma schema, migrations, indexes | DB ready |
| 1.3 | NextAuth (credentials + Google), roles, protected routes | User sign-in |
| 1.4 | Google OAuth for GMB, GoogleConnection CRUD, token storage/refresh | Google connected |

**Phase 1 complete when:** User can sign in and connect a Google account.

---

## Phase 2: Sync & Location Selection
**Goal:** Pull GBP data and select locations.

| ID | Task | Deliverable |
|----|------|-------------|
| 2.1 | GMB API client (modular), listAccounts, listLocations, getLocation | Google Integration module |
| 2.2 | LocationSyncService: fetch and upsert accounts, locations, categories, attributes, description, services, posts, photos, reviews | Full profile sync |
| 2.3 | Sync API (manual), status/error storage | Sync endpoints |
| 2.4 | Account & Location Picker UI, selection, sync trigger, navigate to dashboard | Location picker screen |

**Phase 2 complete when:** User can select locations and sync profile data into the app.

---

## Phase 3: Dashboard & Audit
**Goal:** Health dashboard and audit scores.

| ID | Task | Deliverable |
|----|------|-------------|
| 3.1 | AuditService: completeness, category, service, description, review, content, media, attributes; weighted overall | Audit scores |
| 3.2 | Trigger audit on sync, persist AuditScore | Score persistence |
| 3.3 | Dashboard API (scores, counts, aggregates) | Dashboard data |
| 3.4 | Location Dashboard UI: Overview, Core Info, Services, Content, Media, Review summary, Performance (if available), Recommendation queue summary | Functional dashboard |
| 3.5 | PerformanceSnapshot (if GMB API supports) | Performance data or placeholder |

**Phase 3 complete when:** Location dashboard shows audit scores and health modules.

---

## Phase 4: AI & Recommendations
**Goal:** AI recommendations and approval workflow.

| ID | Task | Deliverable |
|----|------|-------------|
| 4.1 | AI provider interface + OpenAI (and optionally Anthropic) | Swappable AI backend |
| 4.2 | Recommendation + Approval CRUD, RecommendationService | Data model |
| 4.3 | AI Recommendation Engine: category, service, description, post, review response, media; prioritization | AI recommendations |
| 4.4 | Generate recommendations API (sync or queued) | Generation endpoint |
| 4.5 | Recommendations Board UI: filters, cards, edit, submit, approve, reject | Full recommendations workflow |
| 4.6 | ApprovalEngine: role rules, status lifecycle | Approval enforced |

**Phase 4 complete when:** AI generates recommendations; user can edit, approve, and reject.

---

## Phase 5: Publishing & Changelog
**Goal:** Publish to Google and log changes.

| ID | Task | Deliverable |
|----|------|-------------|
| 5.1 | PublishingEngine: validate approved recs, call Google for supported fields | Publish to Google |
| 5.2 | Handle API success/failure, status update, retry | Failure handling |
| 5.3 | ChangelogService: create entry on publish, before/after | ChangeLog persistence |
| 5.4 | Change Log API + UI, filters, diff view | Changelog screen |
| 5.5 | Publish actions in Recommendations Board, batch publish | Publish in UI |

**Phase 5 complete when:** Approved changes are published to Google and logged.

---

## Phase 6: Reviews & Posts
**Goal:** Review and post management.

| ID | Task | Deliverable |
|----|------|-------------|
| 6.1 | Reviews API, review response draft CRUD, AI draft generation | Reviews backend |
| 6.2 | Reviews Center UI: list, filters, draft editor, approve, publish | Reviews Center |
| 6.3 | Posts API, post draft CRUD, AI idea/draft generation | Posts backend |
| 6.4 | Posts Center UI: drafts, ideas, approve, publish | Posts Center |
| 6.5 | Publish to Google for reviews and posts | Google integration for reviews/posts |

**Phase 6 complete when:** Reviews and posts can be drafted, approved, and published.

---

## Phase 7: Services & Production Readiness
**Goal:** Services management and production polish.

| ID | Task | Deliverable |
|----|------|-------------|
| 7.1 | Services API, AI suggestions, Services Manager UI | Services Manager |
| 7.2 | User management (Admin): list, create, role assignment | User management |
| 7.3 | Settings screen: users, AI tone, sync preferences | Settings |
| 7.4 | BullMQ jobs: sync, token refresh, optional recommendation generation | Background workers |
| 7.5 | Error handling, loading/empty states, notifications, responsive layout | UX polish |

**Phase 7 complete when:** Full V1 feature set; production-ready UX.

---

## MVP Completion Criteria

V1 MVP is done when:

1. ✅ Connect Google and sync GBP locations  
2. ✅ Dashboard shows audit scores and health  
3. ✅ AI generates recommendations across types  
4. ✅ Edit, approve, publish recommendations  
5. ✅ Reviews: AI drafts, approve, publish  
6. ✅ Posts: drafts, approve, publish  
7. ✅ Services: AI suggestions, add/edit  
8. ✅ Changelog records all published changes  
9. ✅ Settings: user/role management  
10. ✅ Background sync runs reliably  

---

## Phase-to-Sprint Suggestion

| Phase | Focus | Est. Sprints |
|-------|-------|--------------|
| 1 | Foundation | 1 |
| 2 | Sync & Selection | 1 |
| 3 | Dashboard & Audit | 1 |
| 4 | AI & Recommendations | 1–2 |
| 5 | Publishing & Changelog | 1 |
| 6 | Reviews & Posts | 1 |
| 7 | Services & Polish | 1 |

**Total:** ~7–8 sprints for full V1 MVP.
