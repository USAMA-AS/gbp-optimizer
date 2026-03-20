# GBP Optimizer — Relational Database Schema

## Overview
This schema supports GBP optimization only: Google connections, locations, profile data, audits, recommendations, approvals, and changelog. All entities are designed for PostgreSQL with Prisma ORM.

---

## Entity Relationship Diagram (Logical)

```
User ─────┬─────────────── GoogleConnection ───── BusinessAccount ───── Location
          │                           │                    │
          │                           └────────────────────┼──────────────────────────────────┐
          │                                                │                                  │
          │                                                ├── Category                        │
          │                                                ├── Attribute                       │
          │                                                ├── BusinessDescription             │
          │                                                ├── Service                         │
          │                                                ├── Post                            │
          │                                                ├── PhotoAsset                      │
          │                                                ├── Review ───── ReviewResponseDraft │
          │                                                ├── PerformanceSnapshot             │
          │                                                ├── AuditScore                      │
          │                                                ├── Recommendation ───── Approval   │
          │                                                └── ChangeLog                       │
```

---

## Schema Definition

### User
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| name | VARCHAR(255) | NOT NULL | Display name |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Login identifier |
| role | ENUM | NOT NULL | admin, strategist, specialist, viewer |
| password_hash | VARCHAR(255) | NULL | For non-OAuth users |
| image | VARCHAR(512) | NULL | Avatar URL |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `email` (unique)

---

### GoogleConnection
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| user_id | UUID | FK(User), NOT NULL | Owner of connection |
| google_account_email | VARCHAR(255) | NOT NULL | Connected Google account |
| access_token_reference | VARCHAR(512) | NULL | Ref to encrypted token (external store) |
| refresh_token_reference | VARCHAR(512) | NULL | Ref to encrypted refresh token |
| token_expiry | TIMESTAMPTZ | NULL | Access token expiry |
| scopes | TEXT[] | NULL | Granted OAuth scopes |
| status | VARCHAR(50) | NOT NULL, default 'active' | active, revoked, expired |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `user_id`, `status`
**Relations:** User (many-to-one)

---

### BusinessAccount
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| google_connection_id | UUID | FK(GoogleConnection), NOT NULL | Source connection |
| external_account_id | VARCHAR(255) | NOT NULL | GMB account ID |
| account_name | VARCHAR(255) | NOT NULL | Display name |
| account_type | VARCHAR(50) | NULL | organization, person |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `google_connection_id`, UNIQUE(google_connection_id, external_account_id)
**Relations:** GoogleConnection (many-to-one), Location (one-to-many)

---

### Location
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| business_account_id | UUID | FK(BusinessAccount), NOT NULL | Parent account |
| external_location_id | VARCHAR(255) | NOT NULL | GMB location ID |
| location_name | VARCHAR(255) | NOT NULL | Business name at location |
| store_code | VARCHAR(100) | NULL | Internal code |
| status | VARCHAR(50) | NOT NULL, default 'active' | active, closed, suspended |
| primary_phone | VARCHAR(50) | NULL | |
| website_url | VARCHAR(512) | NULL | |
| profile_url | VARCHAR(512) | NULL | GBP URL |
| location_type | VARCHAR(50) | NULL | storefront, service_area, hybrid |
| address_json | JSONB | NULL | Full address structure |
| service_area_json | JSONB | NULL | Service area definition |
| latitude | DECIMAL(10,8) | NULL | |
| longitude | DECIMAL(11,8) | NULL | |
| hours_json | JSONB | NULL | Regular hours |
| special_hours_json | JSONB | NULL | Special hours |
| last_synced_at | TIMESTAMPTZ | NULL | Last successful sync |
| sync_status | VARCHAR(50) | NULL | success, failed, in_progress |
| sync_error | TEXT | NULL | Last sync error |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `business_account_id`, UNIQUE(business_account_id, external_location_id)
**Relations:** BusinessAccount (many-to-one), many child entities (one-to-many)

---

### Category
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| external_category_id | VARCHAR(255) | NULL | GMB category ID |
| category_name | VARCHAR(255) | NOT NULL | Display name |
| is_primary | BOOLEAN | NOT NULL, default false | |
| source | VARCHAR(50) | NULL | google, manual |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, UNIQUE(location_id, external_category_id) where external_category_id not null
**Relations:** Location (many-to-one)

---

### Attribute
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| external_attribute_id | VARCHAR(255) | NULL | |
| attribute_name | VARCHAR(255) | NOT NULL | |
| attribute_value | VARCHAR(255) | NULL | |
| source | VARCHAR(50) | NULL | google, manual |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, (location_id, attribute_name)
**Relations:** Location (many-to-one)

---

### BusinessDescription
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL, UNIQUE | One per location |
| current_text | TEXT | NULL | |
| last_synced_at | TIMESTAMPTZ | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id` (unique)
**Relations:** Location (one-to-one)

---

### Service
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| external_service_id | VARCHAR(255) | NULL | |
| service_name | VARCHAR(255) | NOT NULL | |
| description | TEXT | NULL | |
| category_group | VARCHAR(255) | NULL | Logical grouping |
| status | VARCHAR(50) | NOT NULL, default 'active' | active, removed |
| display_order | INT | NULL | Sort order |
| source | VARCHAR(50) | NULL | google, manual |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, (location_id, service_name)
**Relations:** Location (many-to-one)

---

### Post
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| external_post_id | VARCHAR(255) | NULL | |
| post_type | VARCHAR(50) | NULL | standard, offer, event, alert |
| title | VARCHAR(255) | NULL | |
| body | TEXT | NULL | |
| cta_type | VARCHAR(50) | NULL | call, book, order, learn_more |
| cta_url | VARCHAR(512) | NULL | |
| media_json | JSONB | NULL | Media URLs, captions |
| publish_status | VARCHAR(50) | NULL | published, draft, failed |
| published_at | TIMESTAMPTZ | NULL | |
| source | VARCHAR(50) | NULL | google, gbp_optimizer |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, `published_at`, `publish_status`
**Relations:** Location (many-to-one)

---

### PhotoAsset
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| external_media_id | VARCHAR(255) | NULL | |
| file_name | VARCHAR(255) | NULL | |
| media_type | VARCHAR(50) | NULL | photo, video, logo, cover |
| topic_tag | VARCHAR(255) | NULL | |
| service_tag | VARCHAR(255) | NULL | |
| uploaded_at | TIMESTAMPTZ | NULL | |
| source | VARCHAR(50) | NULL | google, manual |
| metadata_json | JSONB | NULL | Dimensions, etc. |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, `media_type`, `uploaded_at`
**Relations:** Location (many-to-one)

---

### Review
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| external_review_id | VARCHAR(255) | NULL | |
| reviewer_name | VARCHAR(255) | NULL | |
| rating | INT | NULL | 1-5 |
| review_text | TEXT | NULL | |
| review_date | TIMESTAMPTZ | NULL | |
| response_status | VARCHAR(50) | NULL | responded, pending |
| response_text | TEXT | NULL | |
| responded_at | TIMESTAMPTZ | NULL | |
| sentiment_score | DECIMAL(3,2) | NULL | -1 to 1 |
| keyword_summary_json | JSONB | NULL | Extracted themes |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, `response_status`, UNIQUE(location_id, external_review_id)
**Relations:** Location (many-to-one), ReviewResponseDraft (one-to-many)

---

### ReviewResponseDraft
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| review_id | UUID | FK(Review), NOT NULL | |
| draft_text | TEXT | NOT NULL | |
| tone | VARCHAR(50) | NULL | professional, friendly, empathetic |
| ai_model | VARCHAR(100) | NULL | Model used |
| status | VARCHAR(50) | NOT NULL, default 'draft' | draft, needs_review, approved, published |
| edited_by_user_id | UUID | FK(User), NULL | |
| approved_by_user_id | UUID | FK(User), NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `review_id`, `status`
**Relations:** Review (many-to-one), User (many-to-one)

---

### PerformanceSnapshot
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| snapshot_date | DATE | NOT NULL | |
| calls | INT | NULL | |
| website_clicks | INT | NULL | |
| direction_requests | INT | NULL | |
| profile_views | INT | NULL | |
| search_terms_json | JSONB | NULL | Search term counts |
| photo_views | INT | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, UNIQUE(location_id, snapshot_date)
**Relations:** Location (many-to-one)

---

### AuditScore
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| audit_date | DATE | NOT NULL | |
| overall_score | INT | NULL | 0-100 |
| completeness_score | INT | NULL | 0-100 |
| category_score | INT | NULL | 0-100 |
| service_score | INT | NULL | 0-100 |
| content_score | INT | NULL | 0-100 |
| media_score | INT | NULL | 0-100 |
| review_score | INT | NULL | 0-100 |
| engagement_score | INT | NULL | 0-100 |
| attribute_score | INT | NULL | 0-100 |
| notes_json | JSONB | NULL | Rationale, suggestions |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, UNIQUE(location_id, audit_date)
**Relations:** Location (many-to-one)

---

### Recommendation
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| recommendation_type | VARCHAR(50) | NOT NULL | category, service, description, post, review_response, media, attribute |
| priority | VARCHAR(50) | NOT NULL | critical, high, medium, low |
| title | VARCHAR(255) | NOT NULL | |
| summary | TEXT | NULL | |
| rationale | TEXT | NULL | Why this recommendation |
| target_entity_type | VARCHAR(50) | NULL | category, service, business_description, etc. |
| target_entity_id | UUID | NULL | FK to target entity |
| current_value_json | JSONB | NULL | Current state |
| proposed_value_json | JSONB | NULL | Suggested change |
| ai_confidence | DECIMAL(3,2) | NULL | 0-1 |
| estimated_impact | VARCHAR(50) | NULL | high, medium, low |
| status | VARCHAR(50) | NOT NULL, default 'new' | new, drafted, needs_review, approved, rejected, published, failed |
| created_by_system | BOOLEAN | NOT NULL, default true | |
| created_by_user_id | UUID | FK(User), NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, `status`, `recommendation_type`, `priority`
**Relations:** Location (many-to-one), Approval (one-to-many)

---

### Approval
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| recommendation_id | UUID | FK(Recommendation), NOT NULL | |
| submitted_by_user_id | UUID | FK(User), NULL | |
| reviewed_by_user_id | UUID | FK(User), NULL | |
| decision | VARCHAR(50) | NOT NULL | approved, rejected |
| review_notes | TEXT | NULL | |
| reviewed_at | TIMESTAMPTZ | NULL | |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `recommendation_id`, `reviewed_by_user_id`
**Relations:** Recommendation (many-to-one), User (many-to-one)

---

### ChangeLog
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default uuid_generate_v4() | Primary key |
| location_id | UUID | FK(Location), NOT NULL | |
| entity_type | VARCHAR(50) | NOT NULL | category, service, description, review_response, etc. |
| entity_id | UUID | NULL | Target entity |
| action_type | VARCHAR(50) | NOT NULL | create, update, delete |
| previous_value_json | JSONB | NULL | Before |
| new_value_json | JSONB | NULL | After |
| triggered_by | VARCHAR(50) | NULL | recommendation, manual |
| recommendation_id | UUID | FK(Recommendation), NULL | |
| approved_by_user_id | UUID | FK(User), NULL | |
| published_by_user_id | UUID | FK(User), NULL | |
| published_at | TIMESTAMPTZ | NULL | |
| publish_result | VARCHAR(50) | NULL | success, failed, pending |
| publish_error | TEXT | NULL | API error if failed |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | |

**Indexes:** `location_id`, `created_at`, `entity_type`
**Relations:** Location (many-to-one), Recommendation (many-to-one), User (many-to-one)

---

## Prisma Schema File

A ready-to-use `schema.prisma` will be generated in the project root when implementation begins. This document serves as the canonical reference for the relational design.
