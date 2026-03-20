# Phase 2 — Google Auth + Account/Location Connection

## What Was Implemented

### Backend

- **Google OAuth for GBP** — Separate OAuth flow for Business Profile API (not NextAuth sign-in)
- **TokenManager** — Encrypted token storage (AES-256-GCM), refresh logic, expiry handling
- **GoogleConnectionService** — CRUD connections, initiate OAuth, complete callback, revoke
- **GoogleIntegrationService** — `listAccounts`, `listLocations`, `getLocationDetails` (GBP API client)
- **LocationSyncService** — Sync accounts from Google → DB, sync locations per account
- **API routes** — Connections, accounts, locations, sync endpoints

### Frontend

- **Connect page** (`/connect`) — Focused "Connect Google" entry; shows connected state, link to accounts
- **Account picker** (`/accounts`) — Connect Google, list connections, sync accounts, expand accounts to show locations, sync locations, revoke, set current account/location
- **Location picker** — Integrated in account picker (expandable locations per account)
- **Locations list** (`/locations`) — All locations across connections; set current location
- **Location detail** (`/locations/[id]`) — Placeholder dashboard (Phase 3)

### Data Model

- `google_connections` — OAuth tokens (encrypted), scopes, status
- `business_accounts` — Synced from Google account list
- `locations` — Synced from Google location list per account
- `user_location_context` — Selected account and location per user (for dashboard context)

---

## What Still Needs Real API Credentials and Manual Setup

### 1. Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project (or use existing)
3. **Enable APIs:**
   - Business Profile API (formerly My Business API)
   - My Business Account Management API
   - My Business Business Information API

### 2. OAuth 2.0 Credentials (for GBP — separate from sign-in)

1. **OAuth consent screen**
   - Configure app name, support email
   - Add test users if app is in "Testing" (required until verified)
   - Add scope: `https://www.googleapis.com/auth/business.manage`

2. **Create OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:3000` (and production URL)
   - Authorized redirect URIs: `http://localhost:3000/api/google/callback` (and production)

3. **Add to `.env`:**
   ```
   GMB_CLIENT_ID=xxx.apps.googleusercontent.com
   GMB_CLIENT_SECRET=xxx
   GMB_REDIRECT_URI=http://localhost:3000/api/google/callback
   ```

### 3. Token Encryption Key

Generate a 32+ character secret:

```bash
openssl rand -base64 32
```

Add to `.env`:

```
TOKEN_ENCRYPTION_KEY=<output from above>
```

**Required** when using GBP connection. Tokens are encrypted at rest using AES-256-GCM.

### 4. Google Business Profile Access

- Users must have a [Google Business Profile](https://business.google.com/) with verified locations
- The Google account used in the OAuth flow must have access to the business accounts and locations
- For testing: use an account that owns or manages at least one GBP location

---

## Environment Summary

| Variable | Required for GBP | Purpose |
|----------|------------------|---------|
| `GMB_CLIENT_ID` | Yes | OAuth client ID from Google Cloud |
| `GMB_CLIENT_SECRET` | Yes | OAuth client secret |
| `GMB_REDIRECT_URI` | Yes | Must match Google Cloud redirect URI exactly |
| `TOKEN_ENCRYPTION_KEY` | Yes | 32+ chars, for encrypting access/refresh tokens |
| `DATABASE_URL` | Yes | PostgreSQL connection |
| `NEXTAUTH_SECRET` | Yes | Session encryption |

---

## OAuth Flow

1. User clicks **Connect Google** on `/accounts`
2. App creates pending connection, redirects to Google OAuth
3. User signs in and grants `business.manage` scope
4. Google redirects to `/api/google/callback?code=...&state=...`
5. App exchanges code for tokens, fetches user email, stores encrypted tokens
6. User redirected to `/accounts?connected=<id>`
7. User clicks **Sync accounts** → fetches from `mybusinessaccountmanagement.googleapis.com`
8. User expands account, clicks **Sync locations** → fetches from `mybusinessbusinessinformation.googleapis.com`

---

## When GBP Credentials Are Not Configured

- **Connect Google** button is hidden on Connect and Accounts pages
- Stub providers return mock account/location data for development/demo
- Sync actions use stub data; no real Google API calls
- App remains fully functional for all other routes

---

## What Remains for Phase 3

- **Full GBP sync** — Sync categories, attributes, business description, services, posts, reviews, etc.
- **Location dashboard** — Rich dashboard per location with insights and recommendations
- **AI recommendation engine** — Generate and surface optimization recommendations
- **Approval workflows** — Draft, review, approve before publishing
- **Publishing engine** — Publish changes to Google Business Profile
