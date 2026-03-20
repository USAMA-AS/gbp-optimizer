# GBP Optimizer V1 — Critical Schema Review

**Purpose:** Pressure-test the PostgreSQL schema against real GBP Optimizer workflows before implementation.

**Status:** All required changes have been applied to `02-schema.sql`. Schema is implementation-ready.

---

## 1. Schema Risks

### 1.1 HIGH — Draft vs. Live Data (Sync Will Overwrite)

| Risk | Detail |
|------|--------|
| **Posts table mixes synced and draft data** | Sync fetches published posts from Google. Our drafts have `source=gbp_optimizer`, `publish_status=draft`, `external_post_id=NULL`. If sync does a full replace or indiscriminate delete, **drafts will be wiped**. |
| **Services table same issue** | Services we add via recommendation (not yet published) have no `external_service_id`. Sync must never delete rows where `source=gbp_optimizer` and `external_service_id IS NULL`. |
| **Sync logic constraint** | Sync must be **additive/upsert only**: match on `external_*` ID; never delete rows that represent in-app drafts or unpublished additions. |

**Mitigation:** Document sync rules in LocationSyncService. Never `DELETE FROM posts` or `DELETE FROM services`; only upsert by external ID. Add application-level guard.

---

### 1.2 HIGH — Approval Audit Trail Gaps

| Risk | Detail |
|------|--------|
| **Posts have no approval fields** | `posts` table lacks `approved_by_user_id`, `approved_at`, `approval_notes`. When a post draft is approved, we only change status—no record of who approved or when. |
| **Approvals table only for recommendations** | Review drafts and post drafts use `draft_status` (needs_review → approved) but have no corresponding `approvals` row. We lose: who approved, when, notes, rejection history. |
| **Inconsistent audit model** | Recommendations → full approval history. Reviews/Posts → status flip only. |

**Mitigation:** Add `approved_by_user_id`, `approved_at`, `rejected_by_user_id`, `rejected_at`, `rejection_notes` to both `posts` and `review_response_drafts`. Optionally introduce a unified `approval_history` table for all entity types (see Recommendations).

---

### 1.3 MEDIUM — Posts Publish Status Incomplete

| Risk | Detail |
|------|--------|
| **Missing states** | `publish_status` enum: `published`, `draft`, `failed`. Workflow requires: `draft` → `needs_review` → `approved` → `published`. We cannot represent "approved, awaiting publish." |
| **Result** | Cannot distinguish "approved and ready to publish" from "still in draft." |

**Mitigation:** Extend `publish_status` to include `needs_review` and `approved`. Or add separate `approval_status` column.

---

### 1.4 MEDIUM — Review Duplicate Risk

| Risk | Detail |
|------|--------|
| **NULL external_review_id** | `UNIQUE (location_id, external_review_id)` — in PostgreSQL, NULLs are distinct in unique constraints. Multiple reviews with `external_review_id=NULL` can exist, causing duplicates for reviews Google does not provide an ID for. |
| **Sync deduplication** | If Google returns reviews without IDs, we may insert duplicates. |

**Mitigation:** Use partial unique index: `UNIQUE (location_id, external_review_id) WHERE external_review_id IS NOT NULL`. For NULLs, rely on `(location_id, review_date, reviewer_name, review_text)` or similar for deduplication in application. Document sync behavior.

---

### 1.5 MEDIUM — Stale Recommendation References

| Risk | Detail |
|------|--------|
| **Polymorphic target_entity_id** | `recommendations.target_entity_id` points to categories, services, etc. No FK. If we delete a service, the recommendation still points to a dead UUID. |
| **Stale current_value_json** | Sync updates `business_descriptions.current_text`. Recommendation’s `current_value_json` becomes outdated. |

**Mitigation:** Application must validate `target_entity_id` exists before publish. Optional: add `recommendation_stale_at` or `based_on_sync_at` to detect when underlying data changed. Document as application responsibility.

---

### 1.6 MEDIUM — Indexing Gaps for Dashboard

| Risk | Detail |
|------|--------|
| **Composite indexes missing** | Dashboard queries filter by `location_id` + one other column. Single-column indexes force index-and-filter; composite indexes would be faster. |
| **Specific gaps** | `audit_scores`: need `(location_id, audit_date DESC)` for "latest audit." `recommendations`: need `(location_id, status)` for "pending count." `reviews`: need `(location_id, response_status)`. `change_log`: need `(location_id, created_at DESC)` for recent activity. |

**Mitigation:** Add composite indexes (see Recommended Changes).

---

### 1.7 MEDIUM — No Sync Run History

| Risk | Detail |
|------|--------|
| **Last sync only** | `locations.last_synced_at`, `sync_status`, `sync_error` overwrite on each run. No history of failures, retries, or run duration. |
| **Debugging** | Cannot answer "has this location ever synced successfully?" or "how many sync failures in the last 7 days?" |

**Mitigation:** Add `sync_runs` table (optional for V1; document as enhancement).

---

### 1.8 LOW — Multi-User / Shared Access

| Risk | Detail |
|------|--------|
| **Connection per user** | Each `google_connection` belongs to one user. If two users need the same locations, they each connect → duplicate `business_accounts` and `locations`. |
| **No location-level access** | Cannot assign "Specialist A handles Location 1, Specialist B handles Location 2" without org/workspace model. |

**Mitigation:** Accept as V1 limitation. Document: one connection per user; sharing requires shared login. Future: `location_user_access` or org model.

---

### 1.9 LOW — Change Log Location Cascade

| Risk | Detail |
|------|--------|
| **CASCADE on location delete** | Deleting a location cascades to `change_log`. Historical audit trail is lost. |
| **Rare operation** | Location delete is uncommon for internal tool. |

**Mitigation:** Document. If retention is critical, consider `ON DELETE SET NULL` for `location_id` and allow orphaned changelog for compliance. Defer to V2 unless required.

---

### 1.10 LOW — Recommendations Unique Constraint

| Risk | Detail |
|------|--------|
| **Multiple similar recommendations** | AI can generate duplicate recommendations (e.g., same service suggestion). No unique constraint prevents it. |
| **Application deduplication** | Deduplication should happen in AI engine or before insert. |

**Mitigation:** Application logic. Optional: add unique constraint on `(location_id, recommendation_type, target_entity_id, md5(proposed_value_json::text))` for strict deduplication—likely overkill for V1.

---

## 2. Recommended Changes

### 2.1 Required Before Implementation

| Change | Type | Detail |
|--------|------|--------|
| **Extend posts publish_status** | Enum | Add `needs_review`, `approved` to `publish_status` enum. |
| **Add approval fields to posts** | Columns | `approved_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL`, `approved_at TIMESTAMPTZ`, `rejected_by_user_id`, `rejected_at`, `rejection_notes TEXT`. |
| **Add approval fields to review_response_drafts** | Columns | `approved_at TIMESTAMPTZ`, `rejected_by_user_id`, `rejected_at`, `rejection_notes` (we have `approved_by_user_id`). |
| **Fix reviews unique constraint** | Index | Replace `UNIQUE (location_id, external_review_id)` with partial: `UNIQUE (location_id, external_review_id) WHERE external_review_id IS NOT NULL`. Add application rule for deduplicating reviews with NULL external IDs. |
| **Document sync rules** | Application | Explicit rules: never delete draft posts; never delete services without external_id where source=gbp_optimizer; upsert-only by external ID. |

---

### 2.2 Recommended (High Value)

| Change | Type | Detail |
|--------|------|--------|
| **Composite index: audit_scores** | Index | `(location_id, audit_date DESC)` for latest audit per location. |
| **Composite index: recommendations** | Index | `(location_id, status)` for dashboard pending count. |
| **Composite index: reviews** | Index | `(location_id, response_status)` for unresponded count. |
| **Composite index: change_log** | Index | `(location_id, created_at DESC)` for recent changes. |
| **Composite index: posts** | Index | `(location_id, publish_status)` for draft count. |
| **Composite index: review_response_drafts** | Index | `(status)` where status = 'needs_review' for approvals queue. |

---

### 2.3 Optional (V2 or Later)

| Change | Type | Detail |
|--------|------|--------|
| **sync_runs table** | Table | `location_id`, `started_at`, `completed_at`, `status`, `records_synced`, `error`. |
| **Unified approval_history** | Table | Polymorphic: `entity_type`, `entity_id`, `decision`, `user_id`, `notes`, `created_at`. Use for recommendations, review drafts, post drafts. |
| **change_log location_id SET NULL** | FK | Retain changelog when location deleted. |
| **location_user_access** | Table | Multi-user assignment to locations. |

---

## 3. Unnecessary Tables

**Assessment:** No tables are unnecessary for V1. Each supports a defined workflow.

---

## 4. Updated Table List (Post-Review)

### 4.1 No New Tables Required for V1

All 18 existing tables remain. Recommended additions are columns and indexes only.

### 4.2 Column Additions Summary

| Table | New Columns |
|-------|-------------|
| `posts` | `approved_by_user_id`, `approved_at`, `rejected_by_user_id`, `rejected_at`, `rejection_notes` |
| `review_response_drafts` | `approved_at`, `rejected_by_user_id`, `rejected_at`, `rejection_notes` |

### 4.3 Enum Addition

| Enum | New Values |
|------|------------|
| `publish_status` | `needs_review`, `approved` |

### 4.4 New Indexes

| Index | Table | Columns |
|-------|-------|---------|
| `idx_audit_scores_location_date` | audit_scores | (location_id, audit_date DESC) |
| `idx_recommendations_location_status` | recommendations | (location_id, status) |
| `idx_reviews_location_response_status` | reviews | (location_id, response_status) |
| `idx_change_log_location_created` | change_log | (location_id, created_at DESC) |
| `idx_posts_location_status` | posts | (location_id, publish_status) |
| `idx_review_response_drafts_needs_review` | review_response_drafts | (status) WHERE status = 'needs_review' |

### 4.5 Index Change

| Before | After |
|--------|-------|
| `UNIQUE (location_id, external_review_id)` on reviews (table constraint) | Partial unique index `idx_reviews_location_external` on `(location_id, external_review_id) WHERE external_review_id IS NOT NULL`; table constraint removed. App dedupes reviews with NULL external_review_id. |

---

## 5. Updated Relationship Notes

### 5.1 Approval Flow Consistency

- **Recommendations:** `recommendations.status` + `approvals` table (full history).
- **Review drafts:** `review_response_drafts.status` + `approved_by_user_id`, `approved_at`, `rejected_by_user_id`, `rejected_at`, `rejection_notes`.
- **Post drafts:** `posts.publish_status` + `approved_by_user_id`, `approved_at`, `rejected_by_user_id`, `rejected_at`, `rejection_notes`.

All three now support auditability of who approved/rejected and when.

### 5.2 Sync Data Isolation

- **Read from Google:** categories, attributes, business_descriptions, services (with external_id), posts (with external_id), photo_assets, reviews, performance_snapshots.
- **Never overwrite:** posts where `source=gbp_optimizer` AND `external_post_id IS NULL`; services where `source=gbp_optimizer` AND `external_service_id IS NULL`.
- **Upsert key:** Use `external_*_id` for match. Create new row only when no match.

### 5.3 Polymorphic References (Unchanged)

- `recommendations.target_entity_id`: Application must validate before publish.
- `change_log.entity_id`: Application ensures referential integrity when writing.

---

## 6. Sync and Publish Difficulty Prevention

| Concern | Schema Support | Notes |
|---------|----------------|-------|
| **External ID after publish** | `external_service_id`, `external_post_id` nullable | Update from Google response after successful publish. |
| **Publish failure retry** | `proposed_value_json`, `status=failed` | Preserve draft; allow retry without regeneration. |
| **Idempotent sync** | Unique constraints on `(parent, external_id)` | Upsert by external ID; no duplicate rows. |
| **Draft preservation** | `source`, `external_*_id` | Sync logic must never delete/overwrite rows representing app-created drafts. |
| **Changelog on failed publish** | `change_log.publish_result=failed`, `publish_error` | Record attempted publishes for debugging. |

---

## 7. Summary

| Category | Count | Action |
|----------|-------|--------|
| **High risks** | 2 | Implement mitigations (sync rules, approval fields). |
| **Medium risks** | 5 | Implement required changes; add indexes. |
| **Low risks** | 4 | Document; defer or accept. |
| **New tables** | 0 | None for V1. |
| **New columns** | 7 | posts (5), review_response_drafts (3). |
| **Enum changes** | 1 | publish_status +2 values. |
| **Index changes** | 7 | 6 new composite, 1 unique fix. |

**Applied:** All required changes are in `02-schema.sql`. Schema ready for implementation.

---

## 8. Additional Findings (Post-Apply)

| Finding | Severity | Notes |
|---------|----------|-------|
| **No settings table** | LOW | Phase 7 MVP needs AI tone, sync frequency. Options: env vars, or add `app_settings` key-value table. Defer until Phase 7 if using env. |
| **business_descriptions versioning** | LOW | No history of description changes from sync. Changelog captures publishes. Acceptable for V1. |
