# GBP Optimizer V1 — PostgreSQL Schema Overview

## 1. Schema Overview

The schema is normalized into 18 tables across four logical groups:

### 1.1 Identity & Connections
| Table | Purpose |
|-------|---------|
| `users` | Internal users with roles |
| `google_connections` | OAuth connections linking users to Google accounts |
| `business_accounts` | GMB accounts from connected Google |

### 1.2 Location & Profile Data
| Table | Purpose |
|-------|---------|
| `locations` | GBP locations (stores, service areas) |
| `categories` | Primary and secondary GMB categories |
| `attributes` | Location attributes (wheelchair accessible, etc.) |
| `business_descriptions` | One per location |
| `services` | Services offered |
| `posts` | GBP posts (standard, offer, event) |
| `photo_assets` | Photos/media inventory |
| `reviews` | Customer reviews |
| `review_response_drafts` | AI drafts for review responses |
| `performance_snapshots` | Daily performance metrics |

### 1.3 Audit & Recommendations
| Table | Purpose |
|-------|---------|
| `audit_scores` | Per-location audit scores by date |
| `recommendations` | AI-generated or manual recommendations |
| `approvals` | Approval/rejection history for recommendations |

### 1.4 Change Tracking
| Table | Purpose |
|-------|---------|
| `change_log` | Audit trail of all published changes |

---

## 2. Enums

| Enum | Values | Used By |
|------|--------|---------|
| `user_role` | admin, strategist, specialist, viewer | users |
| `connection_status` | active, revoked, expired | google_connections |
| `account_type` | organization, person | business_accounts |
| `location_status` | active, closed, suspended | locations |
| `location_type` | storefront, service_area, hybrid | locations |
| `sync_status` | success, failed, in_progress | locations |
| `source_type` | google, manual, gbp_optimizer | categories, attributes, services, posts, photo_assets |
| `service_status` | active, removed | services |
| `post_type` | standard, offer, event, alert | posts |
| `cta_type` | call, book, order, learn_more | posts |
| `publish_status` | draft, needs_review, approved, published, failed | posts |
| `media_type` | photo, video, logo, cover | photo_assets |
| `response_status` | responded, pending | reviews |
| `draft_status` | draft, needs_review, approved, published | review_response_drafts |
| `draft_tone` | professional, friendly, empathetic | review_response_drafts |
| `recommendation_type` | category, service, description, post, review_response, media, attribute | recommendations |
| `recommendation_priority` | critical, high, medium, low | recommendations |
| `recommendation_status` | new, drafted, needs_review, approved, rejected, published, failed | recommendations |
| `estimated_impact` | high, medium, low | recommendations |
| `approval_decision` | approved, rejected | approvals |
| `changelog_entity_type` | category, service, business_description, post, review_response, attribute, hours, contact | change_log |
| `changelog_action_type` | create, update, delete | change_log |
| `publish_result` | success, failed, pending, partially_applied | change_log |
| `triggered_by` | recommendation, manual | change_log |

---

## 3. External ID Fields

All tables that sync from or publish to Google include `external_*` columns:

| Table | External ID Column |
|-------|-------------------|
| business_accounts | external_account_id |
| locations | external_location_id |
| categories | external_category_id |
| attributes | external_attribute_id |
| services | external_service_id |
| posts | external_post_id |
| photo_assets | external_media_id |
| reviews | external_review_id |

---

## 4. Timestamp Convention

Every table has:
- `created_at` TIMESTAMPTZ NOT NULL DEFAULT now()
- `updated_at` TIMESTAMPTZ NOT NULL DEFAULT now()

An `updated_at` trigger refreshes the timestamp on UPDATE.
