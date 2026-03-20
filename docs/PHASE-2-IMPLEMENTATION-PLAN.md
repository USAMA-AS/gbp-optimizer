# Phase 2 Implementation Plan — Google Auth + GBP Connection Foundation

## Current State vs. Spec

### Already implemented ✓

| Capability | Status | Location |
|------------|--------|----------|
| Google sign-in (app auth) | ✓ | NextAuth + credentials + optional Google provider |
| Session handling | ✓ | NextAuth JWT, SessionProvider, getServerSession |
| Protected routes | ✓ | middleware.ts |
| Auth middleware | ✓ | Redirects unauthenticated to /login |
| Database: users, connections, accounts, locations | ✓ | Prisma schema |
| Google OAuth for GBP (separate from sign-in) | ✓ | token-manager, google-connection.service |
| Secure token storage | ✓ | AES-256-GCM encryption, token-manager |
| Connection CRUD | ✓ | google-connection.service |
| Business account service | ✓ | account.service |
| Location service | ✓ | location.service |
| Account picker UI | ✓ | /accounts |
| Location picker (in account picker) | ✓ | /accounts expandable locations |
| Locations list | ✓ | /locations |
| API routes: connections, accounts, locations, sync | ✓ | app/api |
| OAuth callback | ✓ | /api/google/callback |
| Env validation | ✓ | lib/env.ts |
| Setup documentation | ✓ | docs/PHASE-2-SETUP.md |

### Gaps to implement

| Gap | Spec requirement | Approach |
|-----|------------------|----------|
| Selected account/location context | "persist selected location context for later dashboard use" | Add `user_location_context` table + service + API + UI |
| Stub adapters when GMB not configured | "use clearly marked temporary stub adapters only where necessary" | Add `IGbpAccountProvider` / `IGbpLocationProvider` interfaces + real + stub impls |
| Dedicated Connect Google page | "Connect Google page" as a screen | Add /connect as focused entry point |
| Modular separation | "Google connection repository", "connection validation utility" | Extract connection repo, add validation util |
| OAuth callback in public paths | Callback must work when user returns from Google | Ensure /api/google/callback allows session (user is logged in) — already works |

---

## Implementation Plan

### 1. Auth foundation — no changes
- NextAuth with credentials + optional Google sign-in
- Session, middleware, protected routes already in place

### 2. Database integration — add one table

**New: `user_location_context`**
- Stores selected account + location per user for dashboard context
- `user_id`, `selected_account_id`, `selected_location_id`, `updated_at`
- Enables "choose an account → choose a location → persist for later dashboard use"

### 3. Google connection module — refactor and add adapters

**Refactor:**
- Extract `google-connection.repository.ts` — Prisma CRUD for connections only
- Add `connection-validation.ts` — `isGmbConfigured()`, `validateConnectionActive()`
- Keep `token-manager.ts`, `google-connection.service.ts` as orchestrators

**Add stub adapters:**
- `gbp-account-provider.interface.ts` — interface for listing accounts
- `gbp-account-provider.real.ts` — calls Google API (existing logic)
- `gbp-account-provider.stub.ts` — returns mock accounts when GMB not configured
- Same pattern for locations: `gbp-location-provider.*`
- `account.service` and `location.service` (or sync) choose provider via `isGmbConfigured()`

### 4. Account and location flow — add context persistence

- New service: `user-context.service.ts` — get/set selected account and location
- New API: `GET/PUT /api/user/context` — get/update selected account + location
- Update account picker: "Select" / "Set as current" stores context
- Update locations page: show current context, allow switching

### 5. UI — add Connect page, polish states

- New `/connect` — focused "Connect Google" entry; after connect redirect to /accounts
- Ensure Accounts, Locations have: loading, empty, connected/disconnected, error states (mostly done)
- Nav: add "Connect" link or keep "Accounts" as primary

### 6. Environment and setup — enhance docs
- Already in .env.example and PHASE-2-SETUP.md
- Add explicit "What remains for Phase 3" section

### 7. Constraints respected
- No AI engine, no recommendation generation, no approval workflows, no publishing
- Sync: keep minimal account/location sync as "foundation"; full profile sync deferred to Phase 3

---

## File Creation/Update List

### New files

| File | Purpose |
|------|---------|
| `prisma/migrations/xxx_add_user_location_context/migration.sql` | Add user_location_context table |
| `src/services/google/gbp-account-provider.interface.ts` | Interface for account retrieval |
| `src/services/google/gbp-account-provider.real.ts` | Real Google API account fetcher |
| `src/services/google/gbp-account-provider.stub.ts` | Stub accounts when GMB not configured |
| `src/services/google/gbp-location-provider.interface.ts` | Interface for location retrieval |
| `src/services/google/gbp-location-provider.real.ts` | Real Google API location fetcher |
| `src/services/google/gbp-location-provider.stub.ts` | Stub locations when GMB not configured |
| `src/services/google/google-connection.repository.ts` | Prisma CRUD for google_connections |
| `src/services/google/connection-validation.ts` | isGmbConfigured, validateConnectionActive |
| `src/services/user-context/user-context.service.ts` | Get/set selected account + location |
| `src/services/user-context/index.ts` | Barrel export |
| `src/app/api/user/context/route.ts` | GET/PUT user context |
| `src/app/(protected)/connect/page.tsx` | Connect Google page |

### Files to update

| File | Changes |
|------|---------|
| `prisma/schema.prisma` | Add UserLocationContext model |
| `src/services/google/token-manager.ts` | Use connection-validation for config check |
| `src/services/google/google-connection.service.ts` | Use repository, use validation util |
| `src/services/google/google-integration.service.ts` | Use account/location provider adapters |
| `src/services/locations/location-sync.service.ts` | Use providers (real or stub) based on config |
| `src/services/accounts/account.service.ts` | Optional: support stub accounts when no connections |
| `src/components/layout/nav-shell.tsx` | Add Connect link if desired |
| `src/app/(protected)/accounts/page.tsx` | Add "Set as current" for account/location, call context API |
| `src/app/(protected)/locations/page.tsx` | Show current context, add "Set as current" |
| `docs/PHASE-2-SETUP.md` | Add "What remains for Phase 3" |
| `src/services/index.ts` | Export user-context |

### Files unchanged (already correct)

- `lib/auth.ts`, `middleware.ts`, `app/login/page.tsx`
- `app/api/auth/[...nextauth]/route.ts`, `app/api/google/*`
- `lib/env.ts`, `lib/errors.ts`, `lib/logger.ts`, `lib/token-encryption.ts`
