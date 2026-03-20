-- =============================================================================
-- GBP Optimizer V1 — PostgreSQL Schema
-- =============================================================================
-- Run order: Extensions → Enums → Tables (dependency order) → Indexes → Triggers
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- ENUMS
-- =============================================================================

CREATE TYPE user_role AS ENUM ('admin', 'strategist', 'specialist', 'viewer');
CREATE TYPE connection_status AS ENUM ('active', 'revoked', 'expired');
CREATE TYPE account_type AS ENUM ('organization', 'person');
CREATE TYPE location_status AS ENUM ('active', 'closed', 'suspended');
CREATE TYPE location_type AS ENUM ('storefront', 'service_area', 'hybrid');
CREATE TYPE sync_status AS ENUM ('success', 'failed', 'in_progress');
CREATE TYPE source_type AS ENUM ('google', 'manual', 'gbp_optimizer');
CREATE TYPE service_status AS ENUM ('active', 'removed');
CREATE TYPE post_type AS ENUM ('standard', 'offer', 'event', 'alert');
CREATE TYPE cta_type AS ENUM ('call', 'book', 'order', 'learn_more');
CREATE TYPE publish_status AS ENUM ('draft', 'needs_review', 'approved', 'published', 'failed');
CREATE TYPE media_type AS ENUM ('photo', 'video', 'logo', 'cover');
CREATE TYPE response_status AS ENUM ('responded', 'pending');
CREATE TYPE draft_status AS ENUM ('draft', 'needs_review', 'approved', 'published');
CREATE TYPE draft_tone AS ENUM ('professional', 'friendly', 'empathetic');
CREATE TYPE recommendation_type AS ENUM ('category', 'service', 'description', 'post', 'review_response', 'media', 'attribute');
CREATE TYPE recommendation_priority AS ENUM ('critical', 'high', 'medium', 'low');
CREATE TYPE recommendation_status AS ENUM ('new', 'drafted', 'needs_review', 'approved', 'rejected', 'published', 'failed');
CREATE TYPE estimated_impact AS ENUM ('high', 'medium', 'low');
CREATE TYPE approval_decision AS ENUM ('approved', 'rejected');
CREATE TYPE changelog_entity_type AS ENUM ('category', 'service', 'business_description', 'post', 'review_response', 'attribute', 'hours', 'contact');
CREATE TYPE changelog_action_type AS ENUM ('create', 'update', 'delete');
CREATE TYPE publish_result AS ENUM ('success', 'failed', 'pending', 'partially_applied');
CREATE TYPE triggered_by AS ENUM ('recommendation', 'manual');

-- =============================================================================
-- TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Identity & Connections
-- -----------------------------------------------------------------------------

CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                VARCHAR(255) NOT NULL,
    email               VARCHAR(255) NOT NULL UNIQUE,
    role                user_role NOT NULL,
    password_hash       VARCHAR(255),
    image               VARCHAR(512),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE google_connections (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    google_account_email    VARCHAR(255) NOT NULL,
    access_token_reference  VARCHAR(512),
    refresh_token_reference VARCHAR(512),
    token_expiry            TIMESTAMPTZ,
    scopes                  TEXT[],
    status                  connection_status NOT NULL DEFAULT 'active',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE business_accounts (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    google_connection_id    UUID NOT NULL REFERENCES google_connections(id) ON DELETE CASCADE,
    external_account_id     VARCHAR(255) NOT NULL,
    account_name            VARCHAR(255) NOT NULL,
    account_type            account_type,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (google_connection_id, external_account_id)
);

-- -----------------------------------------------------------------------------
-- Location & Profile Data
-- -----------------------------------------------------------------------------

CREATE TABLE locations (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_account_id     UUID NOT NULL REFERENCES business_accounts(id) ON DELETE CASCADE,
    external_location_id    VARCHAR(255) NOT NULL,
    location_name           VARCHAR(255) NOT NULL,
    store_code              VARCHAR(100),
    status                  location_status NOT NULL DEFAULT 'active',
    primary_phone           VARCHAR(50),
    website_url             VARCHAR(512),
    profile_url             VARCHAR(512),
    location_type           location_type,
    address_json            JSONB,
    service_area_json       JSONB,
    latitude                NUMERIC(10, 8),
    longitude               NUMERIC(11, 8),
    hours_json              JSONB,
    special_hours_json      JSONB,
    last_synced_at          TIMESTAMPTZ,
    sync_status             sync_status,
    sync_error              TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (business_account_id, external_location_id)
);

CREATE TABLE categories (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id             UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    external_category_id    VARCHAR(255),
    category_name           VARCHAR(255) NOT NULL,
    is_primary              BOOLEAN NOT NULL DEFAULT false,
    source                  source_type,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE attributes (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id             UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    external_attribute_id   VARCHAR(255),
    attribute_name          VARCHAR(255) NOT NULL,
    attribute_value         VARCHAR(255),
    source                  source_type,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE business_descriptions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id         UUID NOT NULL UNIQUE REFERENCES locations(id) ON DELETE CASCADE,
    current_text        TEXT,
    last_synced_at      TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE services (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id             UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    external_service_id     VARCHAR(255),
    service_name            VARCHAR(255) NOT NULL,
    description             TEXT,
    category_group          VARCHAR(255),
    status                  service_status NOT NULL DEFAULT 'active',
    display_order           INTEGER,
    source                  source_type,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE posts (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id             UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    external_post_id        VARCHAR(255),
    post_type               post_type,
    title                   VARCHAR(255),
    body                    TEXT,
    cta_type                cta_type,
    cta_url                 VARCHAR(512),
    media_json              JSONB,
    publish_status          publish_status,
    published_at            TIMESTAMPTZ,
    approved_by_user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at             TIMESTAMPTZ,
    rejected_by_user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    rejected_at             TIMESTAMPTZ,
    rejection_notes         TEXT,
    source                  source_type,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE photo_assets (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id         UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    external_media_id   VARCHAR(255),
    file_name           VARCHAR(255),
    media_type          media_type,
    topic_tag           VARCHAR(255),
    service_tag         VARCHAR(255),
    uploaded_at         TIMESTAMPTZ,
    source              source_type,
    metadata_json       JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reviews (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id         UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    external_review_id  VARCHAR(255),
    reviewer_name       VARCHAR(255),
    rating              INTEGER CHECK (rating >= 1 AND rating <= 5),
    review_text         TEXT,
    review_date         TIMESTAMPTZ,
    response_status     response_status,
    response_text       TEXT,
    responded_at        TIMESTAMPTZ,
    sentiment_score     NUMERIC(3, 2) CHECK (sentiment_score >= -1 AND sentiment_score <= 1),
    keyword_summary_json JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Uniqueness for non-NULL external IDs enforced via partial unique index below
);

CREATE TABLE review_response_drafts (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    review_id               UUID NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    draft_text              TEXT NOT NULL,
    tone                    draft_tone,
    ai_model                VARCHAR(100),
    status                  draft_status NOT NULL DEFAULT 'draft',
    edited_by_user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_by_user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at             TIMESTAMPTZ,
    rejected_by_user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    rejected_at             TIMESTAMPTZ,
    rejection_notes         TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE performance_snapshots (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id         UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    snapshot_date       DATE NOT NULL,
    calls               INTEGER,
    website_clicks      INTEGER,
    direction_requests  INTEGER,
    profile_views       INTEGER,
    search_terms_json   JSONB,
    photo_views         INTEGER,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (location_id, snapshot_date)
);

-- -----------------------------------------------------------------------------
-- Audit & Recommendations
-- -----------------------------------------------------------------------------

CREATE TABLE audit_scores (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id         UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    audit_date          DATE NOT NULL,
    overall_score       INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
    completeness_score  INTEGER CHECK (completeness_score IS NULL OR (completeness_score >= 0 AND completeness_score <= 100)),
    category_score      INTEGER CHECK (category_score IS NULL OR (category_score >= 0 AND category_score <= 100)),
    service_score       INTEGER CHECK (service_score IS NULL OR (service_score >= 0 AND service_score <= 100)),
    content_score       INTEGER CHECK (content_score IS NULL OR (content_score >= 0 AND content_score <= 100)),
    media_score         INTEGER CHECK (media_score IS NULL OR (media_score >= 0 AND media_score <= 100)),
    review_score        INTEGER CHECK (review_score IS NULL OR (review_score >= 0 AND review_score <= 100)),
    engagement_score    INTEGER CHECK (engagement_score IS NULL OR (engagement_score >= 0 AND engagement_score <= 100)),
    attribute_score     INTEGER CHECK (attribute_score IS NULL OR (attribute_score >= 0 AND attribute_score <= 100)),
    notes_json          JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (location_id, audit_date)
);

CREATE TABLE recommendations (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id             UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    recommendation_type     recommendation_type NOT NULL,
    priority                recommendation_priority NOT NULL,
    title                   VARCHAR(255) NOT NULL,
    summary                 TEXT,
    rationale               TEXT,
    target_entity_type      VARCHAR(50),
    target_entity_id        UUID,
    current_value_json      JSONB,
    proposed_value_json     JSONB,
    ai_confidence           NUMERIC(3, 2) CHECK (ai_confidence IS NULL OR (ai_confidence >= 0 AND ai_confidence <= 1)),
    estimated_impact        estimated_impact,
    status                  recommendation_status NOT NULL DEFAULT 'new',
    created_by_system       BOOLEAN NOT NULL DEFAULT true,
    created_by_user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE approvals (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recommendation_id       UUID NOT NULL REFERENCES recommendations(id) ON DELETE CASCADE,
    submitted_by_user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_by_user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    decision                approval_decision NOT NULL,
    review_notes            TEXT,
    reviewed_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- Change Tracking
-- -----------------------------------------------------------------------------

CREATE TABLE change_log (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id             UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    entity_type             changelog_entity_type NOT NULL,
    entity_id               UUID,
    action_type             changelog_action_type NOT NULL,
    previous_value_json     JSONB,
    new_value_json          JSONB,
    triggered_by            triggered_by,
    recommendation_id       UUID REFERENCES recommendations(id) ON DELETE SET NULL,
    approved_by_user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    published_by_user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    published_at            TIMESTAMPTZ,
    publish_result          publish_result,
    publish_error           TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- ADDITIONAL INDEXES
-- =============================================================================

CREATE INDEX idx_google_connections_user_id ON google_connections(user_id);
CREATE INDEX idx_google_connections_status ON google_connections(status);

CREATE INDEX idx_business_accounts_google_connection_id ON business_accounts(google_connection_id);

CREATE INDEX idx_locations_business_account_id ON locations(business_account_id);
CREATE INDEX idx_locations_sync_status ON locations(sync_status);
CREATE INDEX idx_locations_last_synced_at ON locations(last_synced_at);

CREATE INDEX idx_categories_location_id ON categories(location_id);
CREATE UNIQUE INDEX idx_categories_location_external ON categories(location_id, external_category_id)
    WHERE external_category_id IS NOT NULL;

CREATE INDEX idx_attributes_location_id ON attributes(location_id);
CREATE INDEX idx_attributes_location_name ON attributes(location_id, attribute_name);

CREATE INDEX idx_services_location_id ON services(location_id);
CREATE INDEX idx_services_location_name ON services(location_id, service_name);

CREATE INDEX idx_posts_location_id ON posts(location_id);
CREATE INDEX idx_posts_location_status ON posts(location_id, publish_status);
CREATE INDEX idx_posts_published_at ON posts(published_at);
CREATE INDEX idx_posts_publish_status ON posts(publish_status);

CREATE INDEX idx_photo_assets_location_id ON photo_assets(location_id);
CREATE INDEX idx_photo_assets_media_type ON photo_assets(media_type);
CREATE INDEX idx_photo_assets_uploaded_at ON photo_assets(uploaded_at);

CREATE INDEX idx_reviews_location_id ON reviews(location_id);
CREATE INDEX idx_reviews_response_status ON reviews(response_status);
CREATE UNIQUE INDEX idx_reviews_location_external ON reviews(location_id, external_review_id)
    WHERE external_review_id IS NOT NULL;
CREATE INDEX idx_reviews_location_response_status ON reviews(location_id, response_status);

CREATE INDEX idx_review_response_drafts_review_id ON review_response_drafts(review_id);
CREATE INDEX idx_review_response_drafts_status ON review_response_drafts(status);
CREATE INDEX idx_review_response_drafts_needs_review ON review_response_drafts(status)
    WHERE status = 'needs_review';

CREATE INDEX idx_performance_snapshots_location_id ON performance_snapshots(location_id);

CREATE INDEX idx_audit_scores_location_id ON audit_scores(location_id);
CREATE INDEX idx_audit_scores_location_date ON audit_scores(location_id, audit_date DESC);

CREATE INDEX idx_recommendations_location_id ON recommendations(location_id);
CREATE INDEX idx_recommendations_status ON recommendations(status);
CREATE INDEX idx_recommendations_location_status ON recommendations(location_id, status);
CREATE INDEX idx_recommendations_type ON recommendations(recommendation_type);
CREATE INDEX idx_recommendations_priority ON recommendations(priority);

CREATE INDEX idx_approvals_recommendation_id ON approvals(recommendation_id);
CREATE INDEX idx_approvals_reviewed_by ON approvals(reviewed_by_user_id);

CREATE INDEX idx_change_log_location_id ON change_log(location_id);
CREATE INDEX idx_change_log_created_at ON change_log(created_at DESC);
CREATE INDEX idx_change_log_location_created ON change_log(location_id, created_at DESC);
CREATE INDEX idx_change_log_entity_type ON change_log(entity_type);

-- =============================================================================
-- UPDATED_AT TRIGGER
-- =============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_users_updated_at
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_google_connections_updated_at
    BEFORE UPDATE ON google_connections FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_business_accounts_updated_at
    BEFORE UPDATE ON business_accounts FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_locations_updated_at
    BEFORE UPDATE ON locations FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_categories_updated_at
    BEFORE UPDATE ON categories FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_attributes_updated_at
    BEFORE UPDATE ON attributes FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_business_descriptions_updated_at
    BEFORE UPDATE ON business_descriptions FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_services_updated_at
    BEFORE UPDATE ON services FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_posts_updated_at
    BEFORE UPDATE ON posts FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_photo_assets_updated_at
    BEFORE UPDATE ON photo_assets FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_reviews_updated_at
    BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_review_response_drafts_updated_at
    BEFORE UPDATE ON review_response_drafts FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_performance_snapshots_updated_at
    BEFORE UPDATE ON performance_snapshots FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_audit_scores_updated_at
    BEFORE UPDATE ON audit_scores FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_recommendations_updated_at
    BEFORE UPDATE ON recommendations FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_approvals_updated_at
    BEFORE UPDATE ON approvals FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trigger_change_log_updated_at
    BEFORE UPDATE ON change_log FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
