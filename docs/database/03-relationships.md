# GBP Optimizer V1 — Schema Relationships

## 1. Relationship Diagram

```
users
  └── google_connections (1:N) — user owns connections
        └── business_accounts (1:N) — account belongs to connection
              └── locations (1:N) — location belongs to account
                    ├── categories (1:N)
                    ├── attributes (1:N)
                    ├── business_descriptions (1:1)
                    ├── services (1:N)
                    ├── posts (1:N)
                    ├── photo_assets (1:N)
                    ├── reviews (1:N)
                    │     └── review_response_drafts (1:N)
                    ├── performance_snapshots (1:N)
                    ├── audit_scores (1:N)
                    ├── recommendations (1:N)
                    │     └── approvals (1:N)
                    └── change_log (1:N)

users
  ├── review_response_drafts (edited_by_user_id, approved_by_user_id, rejected_by_user_id)
  ├── posts (approved_by_user_id, rejected_by_user_id)
  ├── recommendations (created_by_user_id)
  ├── approvals (submitted_by_user_id, reviewed_by_user_id)
  └── change_log (approved_by_user_id, published_by_user_id)
```

---

## 2. Foreign Key Relationships

### 2.1 Identity Chain

| Child | Parent | FK Column | On Delete | Notes |
|-------|--------|-----------|-----------|-------|
| google_connections | users | user_id | CASCADE | Deleting user removes all connections |
| business_accounts | google_connections | google_connection_id | CASCADE | Deleting connection removes accounts |
| locations | business_accounts | business_account_id | CASCADE | Deleting account removes locations |

### 2.2 Location Children (All CASCADE)

All profile data tables reference `locations(id)` with `ON DELETE CASCADE` so that deleting a location removes its profile data, reviews, recommendations, and changelog in one pass.

| Child | FK Column |
|-------|-----------|
| categories | location_id |
| attributes | location_id |
| business_descriptions | location_id |
| services | location_id |
| posts | location_id |
| photo_assets | location_id |
| reviews | location_id |
| performance_snapshots | location_id |
| audit_scores | location_id |
| recommendations | location_id |
| change_log | location_id |

### 2.3 Review → Draft Chain

| Child | Parent | FK Column | On Delete |
|-------|--------|-----------|-----------|
| review_response_drafts | reviews | review_id | CASCADE |
| review_response_drafts | users | edited_by_user_id | SET NULL |
| review_response_drafts | users | approved_by_user_id | SET NULL |
| review_response_drafts | users | rejected_by_user_id | SET NULL |

### 2.4 Post Approval Chain

| Child | Parent | FK Column | On Delete |
|-------|--------|-----------|-----------|
| posts | users | approved_by_user_id | SET NULL |
| posts | users | rejected_by_user_id | SET NULL |

### 2.5 Recommendation → Approval Chain

| Child | Parent | FK Column | On Delete |
|-------|--------|-----------|-----------|
| approvals | recommendations | recommendation_id | CASCADE |
| approvals | users | submitted_by_user_id | SET NULL |
| approvals | users | reviewed_by_user_id | SET NULL |
| recommendations | users | created_by_user_id | SET NULL |

### 2.6 Change Log References

`change_log` references multiple entities but uses `ON DELETE SET NULL` for recommendations and users so that:
- Deleting a recommendation does not orphan changelog entries (they remain as historical record)
- Deleting a user does not remove changelog entries (user IDs become NULL but record persists)

| FK Column | References | On Delete |
|-----------|------------|-----------|
| location_id | locations | CASCADE |
| recommendation_id | recommendations | SET NULL |
| approved_by_user_id | users | SET NULL |
| published_by_user_id | users | SET NULL |

`entity_id` in change_log is a generic UUID pointer to the changed entity (category, service, etc.). It is not a formal FK because it can reference different table types; application logic ensures referential integrity.

---

## 3. Polymorphic / Generic References

### 3.1 recommendation.target_entity_id

Points to the entity being recommended for change. Can reference:
- `categories.id`
- `services.id`
- `business_descriptions.id`
- `reviews.id` (for review response recommendations)
- etc.

No FK constraint; validated in application layer.

### 3.2 change_log.entity_id

Points to the entity that was changed. Can reference any table. No FK; application ensures validity.

### 3.3 change_log.entity_type

Narrowed via enum `changelog_entity_type` so queries can filter by type and join to the correct table when needed.

---

## 4. Uniqueness Constraints

| Table | Constraint | Purpose |
|-------|------------|---------|
| users | email UNIQUE | One account per email |
| business_accounts | (google_connection_id, external_account_id) | One local record per GMB account per connection |
| locations | (business_account_id, external_location_id) | One local record per GMB location per account |
| business_descriptions | location_id UNIQUE | One description per location |
| reviews | (location_id, external_review_id) WHERE external_review_id IS NOT NULL | One local record per GMB review per location when ID present; app dedupes NULLs |
| performance_snapshots | (location_id, snapshot_date) | One snapshot per location per day |
| audit_scores | (location_id, audit_date) | One audit per location per day |
| categories | (location_id, external_category_id) WHERE external_category_id IS NOT NULL | Dedupe categories from sync |

---

## 5. Cascade Behavior Summary

| Action | Effect |
|--------|--------|
| Delete user | Cascades to google_connections. Approvals, changelog: user IDs SET NULL. |
| Delete google_connection | Cascades to business_accounts, then locations, then all location children. |
| Delete location | Cascades to categories, attributes, business_descriptions, services, posts, photo_assets, reviews (and drafts), performance_snapshots, audit_scores, recommendations (and approvals), change_log. |
| Delete review | Cascades to review_response_drafts. |
| Delete recommendation | Cascades to approvals. Changelog: recommendation_id SET NULL. |

---

## 6. Sync and Draft Data Isolation (Application Rules)

**Sync must never delete or overwrite:**

| Table | Condition | Reason |
|-------|-----------|--------|
| posts | `source = 'gbp_optimizer'` AND `external_post_id IS NULL` | In-app drafts not yet published |
| services | `source = 'gbp_optimizer'` AND `external_service_id IS NULL` | Services added via recommendation, not yet published |

**Sync strategy:** Upsert only, matched by `external_*_id`. Insert new row only when no match exists. Never run full-table delete/replace on posts or services.
