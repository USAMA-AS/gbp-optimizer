# GBP Optimizer — V1 Screen Map

## Overview
This document maps all V1 screens, their purpose, navigation, and primary components. The UI should feel like an operator console—focused, actionable, and non-generic.

---

## 1. Screen Hierarchy

```
App Shell (Layout)
├── Login / Connect Google
├── Account & Location Picker
├── Location Dashboard (default after selection)
├── Recommendations Board
├── Reviews Center
├── Posts Center
├── Services Manager
├── Change Log
└── Settings
```

---

## 2. Screen Details

### 2.1 Login / Connect Google
**Route:** `/` (unauthenticated) | `/login`

| Element | Description |
|---------|-------------|
| **Purpose** | Sign in and connect Google account for GBP access |
| **Layout** | Centered card, minimal chrome |
| **Components** | Sign-in form (email/password or OAuth), "Connect Google" CTA |
| **States** | Signed out, connecting Google, permission granted, connection error |
| **Next** | Account & Location Picker |

**Key UI Elements:**
- Sign-in options (internal auth or Google)
- "Connect Google Business Profile" button
- Permission status (scopes requested)
- Error messages for failed connection

---

### 2.2 Account & Location Picker
**Route:** `/accounts` | `/locations`

| Element | Description |
|---------|-------------|
| **Purpose** | Select business account(s) and location(s) to manage |
| **Layout** | List/grid of accounts; expandable locations per account |
| **Components** | Account cards, location checkboxes, sync trigger |
| **States** | Loading, no connections, locations loaded, syncing |
| **Next** | Location Dashboard (after selection) |

**Key UI Elements:**
- Connected Google account(s)
- Business account list from GMB
- Location list with selection (multi-select)
- "Sync Selected" button
- "Go to Dashboard" for selected location(s)

---

### 2.3 Location Dashboard
**Route:** `/locations/[id]` | `/locations/[id]/dashboard`

| Element | Description |
|---------|-------------|
| **Purpose** | Central view of location health, scores, and pending actions |
| **Layout** | Overview card + module grid (2–3 columns) |
| **Components** | Overview, Core Info Health, Services Health, Content Activity, Media Health, Review Center, Performance Snapshot, Recommendations Queue, Change Log |

**Module Map:**

| Module | Content | CTA |
|--------|---------|-----|
| **Overview Card** | Business name, status, last sync, optimization score, completion %, pending count | Sync, View Recommendations |
| **Core Info Health** | Category quality, hours, attributes, description, website/phone | Edit, View Recommendations |
| **Services Health** | Active services count, missing services, description coverage | Services Manager, Generate Suggestions |
| **Content Activity** | Recent posts, cadence, draft count, gaps | Posts Center, Generate Drafts |
| **Media Health** | Photo count, freshness, missing categories | View Recommendations |
| **Review Center** | Unresponded count, avg rating, themes, drafts awaiting approval | Reviews Center |
| **Performance Snapshot** | Calls, clicks, directions, trends | — |
| **Recommendations Queue** | Prioritized actions, severity, draft status | Recommendations Board |
| **Change Log** | Recent changes, who, when | Full Change Log |

**States:** Loading, no sync yet, synced, error

---

### 2.4 Recommendations Board
**Route:** `/locations/[id]/recommendations` | `/recommendations`

| Element | Description |
|---------|-------------|
| **Purpose** | Review, edit, approve, reject, and publish recommendations |
| **Layout** | Filterable list/board; detail panel or modal for selected item |
| **Components** | Filters (type, priority, status), recommendation cards, detail view, approve/reject/publish actions |

**Key UI Elements:**
- Filters: type (category, service, description, post, review_response, media), priority, status
- Sort: priority, date, type
- Card: title, summary, rationale, current vs proposed, status badge
- Actions: Edit, Submit, Approve, Reject, Publish
- "Generate Recommendations" button
- Batch publish for approved items

**States:** Empty, loaded, editing, publishing, error

---

### 2.5 Reviews Center
**Route:** `/locations/[id]/reviews` | `/reviews`

| Element | Description |
|---------|-------------|
| **Purpose** | Manage reviews, AI drafts, and publish responses |
| **Layout** | Review list (filter by responded/pending); detail with draft editor |
| **Components** | Review cards, sentiment/tag display, draft editor, approve/publish |

**Key UI Elements:**
- Tabs: All, Unresponded, Responded
- Review card: rating, text, date, response status
- Draft editor: text area, tone selector
- "Generate Draft" per review
- Approve / Publish actions
- Recurring themes summary

**States:** Loading, empty, draft editing, publishing

---

### 2.6 Posts Center
**Route:** `/locations/[id]/posts` | `/posts`

| Element | Description |
|---------|-------------|
| **Purpose** | Post drafts, ideas, publish history |
| **Layout** | Tabs: Drafts, Published, Ideas |
| **Components** | Post cards, draft editor, post idea list, publish actions |

**Key UI Elements:**
- Draft queue with edit/preview
- "Generate Post Idea" / "Generate Draft"
- Publish history (date, type, status)
- Post ideas list (AI-suggested topics)
- Approve / Publish

**States:** Loading, drafting, publishing

---

### 2.7 Services Manager
**Route:** `/locations/[id]/services`

| Element | Description |
|---------|-------------|
| **Purpose** | View current services, AI suggestions, add/edit services |
| **Layout** | Current services list + suggested services panel |
| **Components** | Service cards, description editor, suggestion cards with "Add" CTA |

**Key UI Elements:**
- Current services (name, description, status)
- "Generate Suggestions" button
- Suggested services: name, suggested description, rationale
- Add to recommendations / approve flow
- Edit existing services

**States:** Loading, suggesting, editing

---

### 2.8 Change Log
**Route:** `/locations/[id]/changelog` | `/changelog`

| Element | Description |
|---------|-------------|
| **Purpose** | Activity history, what changed, who approved/published |
| **Layout** | Chronological list with filters |
| **Components** | Change cards, diff view (before/after), filters |

**Key UI Elements:**
- Filters: entity type, date range, user, action
- Change row: entity, action, previous vs new value, who, when
- Expandable diff for JSON/text changes

**States:** Loading, empty, filtered

---

### 2.9 Settings
**Route:** `/settings`

| Element | Description |
|---------|-------------|
| **Purpose** | User roles, approval rules, AI tone, sync preferences |
| **Layout** | Tabbed or sectioned form |
| **Components** | User list, role selector, approval rules, AI tone, sync schedule |

**Key UI Elements:**
- User management (Admin only): add user, assign role
- Approval rules: who can approve what
- AI tone: professional, friendly, empathetic
- Sync preferences: frequency, which locations
- Connected Google accounts management

**States:** Loading, saving
**Access:** Admin (full), others (limited view)

---

## 3. Navigation Structure

### 3.1 Primary Navigation (Sidebar or Top)
- Dashboard (location-specific when selected)
- Recommendations
- Reviews
- Posts
- Services
- Change Log
- Settings

### 3.2 Location Switcher
- Dropdown or picker in header to switch between selected locations

### 3.3 Breadcrumbs (Optional)
- Accounts > [Account] > [Location] > [Screen]

---

## 4. Screen-to-Route Map

| Screen | Route | Auth Required |
|--------|-------|---------------|
| Login | `/`, `/login` | No |
| Account & Location Picker | `/accounts`, `/locations` | Yes |
| Location Dashboard | `/locations/[id]` | Yes |
| Recommendations Board | `/locations/[id]/recommendations` | Yes |
| Reviews Center | `/locations/[id]/reviews` | Yes |
| Posts Center | `/locations/[id]/posts` | Yes |
| Services Manager | `/locations/[id]/services` | Yes |
| Change Log | `/locations/[id]/changelog`, `/changelog` | Yes |
| Settings | `/settings` | Yes (Admin for most) |

---

## 5. Component Reuse

| Component | Used In |
|-----------|---------|
| ScoreCard | Dashboard (Overview, sub-scores) |
| RecommendationCard | Recommendations Board, Dashboard queue |
| ReviewCard | Reviews Center, Dashboard |
| PostCard | Posts Center, Dashboard |
| ServiceCard | Services Manager, Dashboard |
| ChangeLogRow | Change Log, Dashboard |
| EntityDiff | Change Log, Recommendation detail |
| FilterBar | Recommendations, Reviews, Change Log |
| ActionButton (Approve/Reject/Publish) | Recommendations, Reviews, Posts |
