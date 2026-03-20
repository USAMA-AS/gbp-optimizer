# GBP Optimizer V1 — Screen Map & User Flow

## 1. User Flow Overview

```
┌──────────────────┐     ┌──────────────────────┐     ┌─────────────────────┐
│  Login /         │────▶│  Account & Location   │────▶│  Location           │
│  Connect Google  │     │  Picker               │     │  Dashboard          │
└──────────────────┘     └──────────────────────┘     └──────────┬──────────┘
                                                                  │
         ┌────────────────────────────────────────────────────────┼────────────────────────────────────────┐
         │                    │                    │               │                    │                    │
         ▼                    ▼                    ▼               ▼                    ▼                    ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│ Recommendations │  │ Services        │  │ Reviews     │  │ Posts       │  │ Approvals   │  │ Changelog   │
│ Queue           │  │ Manager         │  │ Center      │  │ Center      │  │             │  │             │
└────────┬────────┘  └─────────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘
         │
         └──────────────────────────────────────┬───────────────────────────────────────┘
                                                │
                                                ▼
                                        ┌─────────────┐
                                        │  Settings   │
                                        └─────────────┘
```

---

## 2. Screen Map

| Screen | Route | Auth | Role Access |
|--------|-------|------|-------------|
| Login / Connect Google | `/`, `/login` | No | — |
| Account & Location Picker | `/accounts`, `/locations` | Yes | All |
| Location Dashboard | `/locations/[id]` | Yes | All |
| Recommendations Queue | `/locations/[id]/recommendations` | Yes | All (Viewer: read-only) |
| Services Manager | `/locations/[id]/services` | Yes | All (Viewer: read-only) |
| Reviews Center | `/locations/[id]/reviews` | Yes | All (Viewer: read-only) |
| Posts Center | `/locations/[id]/posts` | Yes | All (Viewer: read-only) |
| Approvals | `/locations/[id]/approvals` or within Recommendations | Yes | Admin, Strategist |
| Changelog | `/locations/[id]/changelog`, `/changelog` | Yes | All |
| Settings | `/settings` | Yes | Admin (full), others (limited) |

---

## 3. Screen Details

### 3.1 Login / Connect Google

**Purpose**  
Authenticate users and connect a Google account so GBP data can be synced and managed.

**Key Components**
- Sign-in form (email/password or Google OAuth)
- "Connect Google Business Profile" button
- Permission / scope summary (what the app will access)
- Connection status (connected, error, revoked)
- Error messaging for auth or connection failures

**Primary Actions**
- Sign in
- Sign out
- Connect Google account
- Revoke Google connection (if already connected)

**Navigation Relationships**
- **From:** None (entry point when unauthenticated)
- **To:** Account & Location Picker (after successful auth and connection)

---

### 3.2 Account & Location Picker

**Purpose**  
Choose which business accounts and locations to manage in the app and trigger initial sync.

**Key Components**
- Connected Google account indicator
- Business account list (from GMB)
- Expandable location list per account with multi-select
- "Sync Selected Locations" button
- Sync status (in progress, success, error)
- "Go to Dashboard" for selected location(s)

**Primary Actions**
- Select one or more locations
- Sync selected locations
- Go to Location Dashboard for a selected location
- Add more Google connections (links to Settings or Connect flow)

**Navigation Relationships**
- **From:** Login (post-auth), Settings (add connection)
- **To:** Location Dashboard (after selection and optional sync)

---

### 3.3 Location Dashboard

**Purpose**  
Provide a central view of location health, audit scores, and pending work (recommendations, reviews, posts).

**Key Components**
- **Overview card:** Business name, status, last sync, optimization score, completion %, pending recommendations count
- **Core Info Health:** Category, hours, attributes, description, website/phone status
- **Services Health:** Active services count, missing services, description coverage
- **Content Activity:** Recent posts, cadence, draft count
- **Media Health:** Photo count, freshness, missing categories
- **Review Center summary:** Unresponded count, average rating, themes
- **Performance Snapshot:** Calls, clicks, directions, trends (if available)
- **Recommendations Queue preview:** Top prioritized items
- **Changelog preview:** Recent changes

**Primary Actions**
- Sync location
- Go to Recommendations Queue
- Go to Services Manager
- Go to Reviews Center
- Go to Posts Center
- Go to full Changelog
- Switch location (via location switcher)

**Navigation Relationships**
- **From:** Account & Location Picker, any location-scoped screen (via location switcher)
- **To:** Recommendations Queue, Services Manager, Reviews Center, Posts Center, Changelog, Settings

---

### 3.4 Recommendations Queue

**Purpose**  
Show AI-generated and manual recommendations, allow editing, and drive the approve/reject/publish workflow.

**Key Components**
- Filter bar (type, priority, status)
- Sort options (priority, date, type)
- Recommendation cards (title, summary, rationale, current vs proposed, status badge)
- Detail panel or modal (full content, edit form)
- Status badges (new, drafted, needs_review, approved, rejected, published, failed)
- "Generate Recommendations" button

**Primary Actions**
- Generate AI recommendations
- Filter and sort
- Edit draft (inline or modal)
- Submit for approval
- Approve (Admin, Strategist)
- Reject (Admin, Strategist)
- Publish (Admin, Strategist, or Specialist if permitted)
- Batch publish approved items

**Navigation Relationships**
- **From:** Location Dashboard, Services Manager (add service as recommendation)
- **To:** Location Dashboard, Approvals (when filtering by needs_review), Changelog (post-publish)
- **Sibling:** Approvals (approval-focused view)

---

### 3.5 Services Manager

**Purpose**  
Show current services, AI suggestions for missing services, and support adding or editing services through the recommendation flow.

**Key Components**
- Current services list (name, description, status)
- Description editor for existing services
- AI-suggested services panel (name, suggested description, rationale)
- "Generate Suggestions" button
- Add-to-recommendations CTA for each suggestion

**Primary Actions**
- Generate AI service suggestions
- Add suggested service to Recommendations Queue
- Edit existing service (triggers recommendation if published field)
- View service in context of Recommendations Queue

**Navigation Relationships**
- **From:** Location Dashboard
- **To:** Recommendations Queue (add service), Location Dashboard

---

### 3.6 Reviews Center

**Purpose**  
Manage customer reviews, generate AI response drafts, and approve/publish responses.

**Key Components**
- Tabs: All, Unresponded, Responded
- Review cards (rating, text, date, reviewer, response status)
- Sentiment / theme indicators
- Draft editor (text area, tone selector)
- Recurring themes summary

**Primary Actions**
- Generate AI response draft per review
- Edit draft
- Submit for approval
- Approve draft (Admin, Strategist)
- Publish response to Google
- Filter by responded / unresponded

**Navigation Relationships**
- **From:** Location Dashboard
- **To:** Approvals (for drafts awaiting approval), Changelog (post-publish), Location Dashboard
- **Sibling:** Recommendations Queue (review_response type)

---

### 3.7 Posts Center

**Purpose**  
Manage post drafts, AI-generated ideas, and publish posts to GBP.

**Key Components**
- Tabs: Drafts, Published, Ideas
- Post cards (type, title, preview, status)
- Draft editor (title, body, CTA, media)
- Post ideas list (AI-suggested topics)
- Publish history

**Primary Actions**
- Generate post ideas
- Generate post draft from idea
- Edit draft
- Submit for approval
- Approve draft (Admin, Strategist)
- Publish to Google
- Filter by tab

**Navigation Relationships**
- **From:** Location Dashboard
- **To:** Approvals (for drafts awaiting approval), Changelog (post-publish), Location Dashboard
- **Sibling:** Recommendations Queue (post type)

---

### 3.8 Approvals

**Purpose**  
Centralized view of items awaiting approval (recommendations, review drafts, post drafts) for Admin and Strategist roles.

**Key Components**
- Tabs or filters by entity type (recommendation, review_response, post)
- List of items in `needs_review` status
- Summary cards (title, type, submitter, date)
- Detail view with full content and diff
- Approve / Reject controls

**Primary Actions**
- Approve item
- Reject item (with optional notes)
- View full context (navigate to source screen)
- Bulk approve (if supported)

**Navigation Relationships**
- **From:** Location Dashboard, Recommendations Queue, Reviews Center, Posts Center
- **To:** Recommendations Queue, Reviews Center, Posts Center (for context), Changelog (after publish)
- **Note:** Can be implemented as a dedicated screen or a filtered view within Recommendations Queue with cross-links from Reviews/Posts.

---

### 3.9 Changelog

**Purpose**  
Show an audit trail of what changed, who approved and published it, and when.

**Key Components**
- Filters (entity type, date range, user, action type)
- Chronological list of changes
- Change row (entity, action, previous vs new value, who approved, who published, when)
- Expandable diff view for JSON/text changes
- Publish result badge (success, failed, pending)

**Primary Actions**
- Filter by entity type, date, user
- Expand row to view full diff
- Copy or export (optional)

**Navigation Relationships**
- **From:** Location Dashboard, Recommendations Queue, Reviews Center, Posts Center (post-publish)
- **To:** Location Dashboard
- **Note:** Can be location-scoped or global (all locations) depending on route.

---

### 3.10 Settings

**Purpose**  
Manage users, roles, approval rules, AI tone, sync preferences, and connected Google accounts.

**Key Components**
- **Users (Admin):** User list, add user, role selector
- **Approval rules:** Who can approve what (optional config)
- **AI tone:** Professional, friendly, empathetic
- **Sync preferences:** Frequency, default locations
- **Connections:** List connected Google accounts, revoke, add new

**Primary Actions**
- Add user (Admin)
- Update user role (Admin)
- Change AI tone
- Configure sync schedule
- Add Google connection
- Revoke Google connection

**Navigation Relationships**
- **From:** Location Dashboard, any screen (via nav/settings link)
- **To:** Account & Location Picker (after adding connection), Login (after revoking all connections)
- **Access:** Admin (full), others (limited: AI tone, own profile)

---

## 4. Primary Navigation Structure

```
┌─────────────────────────────────────────────────────────────────────────┐
│  GBP Optimizer          [Location: Downtown Store ▾]     [User] [Settings]│
├─────────────────────────────────────────────────────────────────────────┤
│  Dashboard  │  Recommendations  │  Reviews  │  Posts  │  Services  │ ... │
└─────────────────────────────────────────────────────────────────────────┘
```

**Sidebar or top nav (location-scoped when applicable):**
- Dashboard
- Recommendations
- Reviews
- Posts
- Services
- Approvals (Admin, Strategist)
- Changelog
- Settings

**Location switcher:** Dropdown in header to change active location without leaving the current screen type.

---

## 5. Key User Flows

### Flow A: Initial Onboarding
1. Login / Connect Google
2. Account & Location Picker → select locations → Sync
3. Location Dashboard (baseline audit appears)
4. Recommendations Queue → generate recommendations

### Flow B: Approve and Publish
1. Location Dashboard → see pending count
2. Recommendations Queue (or Approvals) → filter by needs_review
3. Review, edit if needed → Approve
4. Publish (single or batch)
5. Changelog → confirm change recorded

### Flow C: Review Response
1. Reviews Center → filter Unresponded
2. Generate draft → Edit → Submit for approval
3. Approvals (or inline) → Approve
4. Publish response
5. Changelog → confirm

### Flow D: Add Service
1. Services Manager → Generate Suggestions
2. Add suggested service to Recommendations Queue
3. Recommendations Queue → Edit → Submit → Approve → Publish
4. Changelog → confirm
