# GBP Optimizer — Project Scaffold

## Folder Structure

```
src/
├── app/
│   ├── api/                    # Next.js API routes
│   │   ├── accounts/
│   │   ├── audit/locations/[id]/
│   │   ├── changelog/
│   │   ├── google/connections/
│   │   ├── locations/
│   │   ├── posts/
│   │   ├── recommendations/
│   │   ├── reviews/
│   │   ├── services/
│   │   ├── approvals/
│   │   └── settings/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   ├── db.ts                   # Prisma client singleton
│   └── errors.ts               # AppError, Errors
├── services/
│   ├── auth/
│   ├── accounts/
│   ├── audit/
│   ├── changelog/
│   ├── google/
│   ├── locations/
│   ├── posts/
│   ├── recommendations/
│   ├── reviews/
│   ├── services/               # ServiceManager (GBP services entity)
│   ├── settings/
│   ├── ai/
│   └── index.ts
└── types/
    ├── index.ts                # Re-exports, ApiResponse, PaginationParams
    └── api.ts                  # DashboardPayload, PendingApproval

prisma/
└── schema.prisma               # Full schema from finalized DB
```

## Route Map

| Group | Routes |
|-------|--------|
| accounts | GET /, GET /[id], POST /sync |
| locations | GET /, POST /sync, GET /[id], GET /[id]/dashboard, POST /[id]/sync, GET /[id]/sync/status, GET /[id]/categories|attributes|services|description|performance |
| audit | GET /locations/[id], GET /locations/[id]/history, POST /locations/[id]/run |
| recommendations | GET /, POST /, GET /[id], PATCH /[id], DELETE /[id], POST /generate, POST /publish-batch, POST /[id]/submit|approve|reject|publish |
| approvals | GET /pending |
| reviews | GET /, GET /[id], POST /[id]/draft, POST /[id]/drafts, GET /themes, PATCH /drafts/[id], POST /drafts/[id]/submit|approve|reject|publish |
| posts | GET /, POST /, GET /[id], PATCH /[id], POST /draft, GET /ideas, POST /[id]/submit|approve|reject|publish |
| services | GET /, POST /, GET /[id], PATCH /[id], POST /suggestions |
| changelog | GET /, GET /[id] |
| google | GET /connections, POST /connections, DELETE /connections/[id], GET /connections/[id]/status, POST /connections/[id]/refresh |
| settings | GET /, PATCH /, GET /users, POST /users, PATCH /users/[id] |

## Service Map

| Service | File | Responsibility |
|---------|------|----------------|
| AuthService | auth/auth.service.ts | Session, role checks |
| GoogleConnectionService | google/google-connection.service.ts | List connections |
| GoogleIntegrationService | google/google-integration.service.ts | GMB API client |
| TokenManager | google/token-manager.ts | Token refresh |
| AccountService | accounts/account.service.ts | List accounts |
| LocationService | locations/location.service.ts | Get location |
| LocationSyncService | locations/location-sync.service.ts | Sync orchestration |
| AuditService | audit/audit.service.ts | Get latest audit |
| RecommendationService | recommendations/recommendation.service.ts | List recommendations |
| ApprovalEngine | recommendations/approval-engine.ts | Submit, approve, reject |
| PublishingEngine | recommendations/publishing-engine.ts | Publish to Google |
| AIRecommendationEngine | ai/ai-recommendation-engine.ts | Generate recommendations |
| ReviewService | reviews/review.service.ts | List reviews |
| PostService | posts/post.service.ts | List posts |
| ServiceManager | services/service-manager.ts | List services |
| ChangelogService | changelog/changelog.service.ts | List changes |
| UserService | settings/user.service.ts | List users |
| SettingsService | settings/settings.service.ts | Org settings |

## Setup

```bash
npm install
cp .env.example .env
# Edit .env with DATABASE_URL, NEXTAUTH_SECRET
npm run db:generate
npm run db:push   # or db:migrate
npm run dev
```
