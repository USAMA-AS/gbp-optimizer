# Phase 6 — Publishing Layer

## Overview

The publishing layer takes approved recommendations, validates them, sends supported changes to Google Business Profile (where implemented), records results, and updates local state.

## Publish Flow

1. **Validate** — Status must be `approved` or `failed` (retry)
2. **Load** — Recommendation with location, business account, Google connection
3. **Connection check** — Google connection must be active
4. **Eligibility** — Adapter must exist; location must have external IDs (synced from Google)
5. **Adapter** — Call the appropriate publish adapter for the entity type
6. **Changelog** — Record attempt with previous/new values, result, error
7. **Status update** — Set recommendation to `published` or `failed`
8. **Post-publish** — If success: update local entity, trigger location sync

## Publish Targets

| Entity Type | Adapter | Status |
|-------------|---------|--------|
| business_description / description | Live GBP API | Implemented |
| service | Placeholder | Pending |
| post | Placeholder | Pending |
| review_response | Placeholder | Pending |
| attribute | Placeholder | Pending |
| category | Placeholder | Pending |
| media | Placeholder | Pending |
| core_info | Placeholder | Pending |

## Result States

- **success** — Publish completed successfully
- **failed** — Publish failed (retry allowed)
- **pending** — Adapter not yet implemented
- **partially_applied** — Reserved for multi-field operations

## Retry Path

Recommendations in `failed` status can be retried via the Publish (Retry) button. No re-approval required.

## API Endpoints

- `POST /api/recommendations/[id]/publish` — Publish single recommendation
- `POST /api/recommendations/publish-batch` — Publish multiple (max 10 per request)

## Permissions

Only `admin` and `strategist` roles can publish. Enforced server-side in API routes.

## Changelog Integration

Every publish attempt creates a changelog entry with:
- Entity type, action type
- Previous value (currentValueJson or originalProposedValueJson)
- New value (proposedValueJson)
- Publish result, error message
- Published by user, timestamp

## Remaining for Phase 7

1. **Post adapter** — Wire to Google Posts API
2. **Review response adapter** — Wire to Google Reviews API
3. **Service adapter** — Wire to GBP services endpoint
4. **Attribute / category / core_info** — Wire to profile update endpoints
5. **Media adapter** — Wire to Google My Business media API
6. **Batch publish UI** — Checkbox selection and bulk action on recommendations queue
