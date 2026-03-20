# Phase 5 — Approval Workflow

## Status Transition Rules

| From           | To             | Action              | Required Role              |
|----------------|----------------|---------------------|----------------------------|
| `new`          | `drafted`      | Edit and save       | specialist, strategist, admin |
| `drafted`      | `drafted`      | Edit and save       | specialist, strategist, admin |
| `new`          | `needs_review` | Submit for review   | specialist, strategist, admin |
| `drafted`      | `needs_review` | Submit for review   | specialist, strategist, admin |
| `needs_review` | `approved`     | Approve             | strategist, admin          |
| `needs_review` | `rejected`     | Reject              | strategist, admin          |
| `needs_review` | `drafted`      | Request changes     | strategist, admin          |
| `approved`     | `published`    | Publish to GBP (Phase 6) | —                    |

**Terminal states:** `rejected`, `published`, `failed` — no further transitions.

**Ready to publish:** Status `approved` means ready for publish. Phase 6 will implement live publishing.

---

## Role Permissions

| Role       | Edit | Submit for review | Approve / Reject / Request changes |
|-----------|------|-------------------|-----------------------------------|
| viewer    | No   | No                | No                                |
| specialist| Yes  | Yes               | No                                |
| strategist| Yes  | Yes               | Yes                               |
| admin     | Yes  | Yes               | Yes                               |

---

## Schema Changes

- `editedAt`, `editedByUserId` — when user saves edits
- `submittedAt`, `submittedByUserId` — when user submits for review
- `originalProposedValueJson` — preserves AI-generated proposed value on first edit
- `Approval` records — created on approve/reject/request_changes with `reviewedByUserId`, `decision`, `priorStatus`, `newStatus`, `reviewNotes`, `reviewedAt`
- `ApprovalDecision` enum — added `request_changes`
- `ChangelogActionType` — added `submitted`, `approved`, `rejected`, `request_changes`
- `ChangelogEntityType` — added `recommendation`

Run `npx prisma migrate deploy` or `npx prisma migrate dev` to apply schema changes.
