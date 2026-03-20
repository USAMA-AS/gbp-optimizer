# Phase 1 — Project Structure

How the GBP Optimizer foundation is organized and why.

---

## 1. Folder Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (protected)/        # Routes requiring auth (nav shell)
│   ├── api/                # API route handlers
│   ├── login/              # Public login page
│   └── layout.tsx          # Root layout
├── components/             # Reusable UI
│   ├── layout/             # Shell, nav
│   └── providers/          # Context providers (Session)
├── lib/                    # Shared utilities
├── services/               # Business logic (modular)
└── types/                  # Shared TypeScript types
```

**Why:** Clear separation of routing, UI, logic, and types to support future GBP features.

---

## 2. Package Setup

- **Next.js 14** (App Router) — routing and rendering
- **TypeScript** — type safety
- **Prisma** — database client and migrations
- **Tailwind CSS** — styling
- **NextAuth.js** — session/auth
- **Zod** — environment validation
- **bcryptjs** — password hashing

---

## 3. Prisma Schema

**File:** `prisma/schema.prisma`

Aligned with `docs/database/02-schema.sql`. Includes:

- Users, roles, auth
- Google connections (Phase 2)
- Business accounts and locations
- Recommendations, reviews, posts, approvals
- Changelog and audit scores

**Why:** Single source of truth for the data model.

---

## 4. Database Client

**File:** `src/lib/db.ts`

Singleton Prisma client used by services and API routes.

**Why:** Avoids multiple instances and connection exhaustion.

---

## 5. Environment Variable Template

**File:** `.env.example`

Documents required and optional env vars. Validated at runtime by `src/lib/env.ts` (Zod).

---

## 6. Shared Types

**Files:** `src/types/index.ts`, `src/types/api.ts`

Common types shared by API routes, services, and components.

---

## 7. App Layout

**File:** `src/app/layout.tsx`

Root layout: `SessionProvider` + global styles. Wraps all pages.

---

## 8. Navigation Shell

**File:** `src/components/layout/nav-shell.tsx`

Top nav with links and sign-out. Active-state styling.

**File:** `src/app/(protected)/layout.tsx`

Layout for protected routes. Renders `NavShell` and main content.

---

## 9. Placeholder Routes

| Route | Purpose |
|-------|---------|
| `/` | Dashboard home |
| `/accounts` | Account & location picker |
| `/locations` | Location list |
| `/recommendations` | AI recommendations queue |
| `/reviews` | Reviews center |
| `/posts` | Posts center |
| `/approvals` | Approval workflow |
| `/changelog` | Published changes |
| `/settings` | App and user settings |
| `/login` | Sign-in (public) |

Placeholder pages only render headings and short descriptions.

---

## 10. Logging and Error Utilities

**File:** `src/lib/logger.ts`

- Levels: debug, info, warn, error
- Structured output for dev/prod

**File:** `src/lib/errors.ts`

- `AppError` — typed HTTP errors
- `Errors` — helpers (Unauthorized, Forbidden, NotFound, BadRequest)
- `handleApiError` — map errors to JSON responses

---

## Service Module Structure

```
src/services/
├── auth/           # Session, roles
├── accounts/       # Business accounts
├── locations/      # Locations, sync (Phase 2)
├── recommendations/
├── reviews/
├── posts/
├── audit/
├── changelog/
├── google/         # Connections, tokens (Phase 2)
├── ai/             # Recommendations (Phase 4)
└── settings/
```

Each module exposes focused functions and stays independent of routing.

---

## What Phase 1 Does Not Include

- Google Business Profile sync (Phase 2)
- AI recommendation logic (Phase 4)
- Full approval/publishing workflows
