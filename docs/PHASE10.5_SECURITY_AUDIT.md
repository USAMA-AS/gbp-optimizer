# Phase 10.5: Security Audit and Adversarial Review

## Executive Summary

A penetration-style security audit was performed on the GBP Optimizer. Several **critical** and **high** risk issues were identified and remediated. This document catalogs findings, fixes applied, and remaining recommendations.

---

## 1. Critical Vulnerabilities (Remediated)

### C1. Missing Role Checks on Posts, Services, and Review Drafts

**Description:** The approval services for posts, services, and review drafts did not enforce role-based permissions. Only location ownership was validated. A **viewer** (lowest role) could approve, reject, submit for review, and publish posts, services, and review responses.

**Exploitation:** As an authenticated viewer, call:
- `POST /api/posts/{id}/approve`
- `POST /api/posts/{id}/publish`
- `POST /api/services/{id}/approve`
- `POST /api/services/{id}/publish`
- `POST /api/reviews/drafts/{id}/approve`
- `POST /api/reviews/drafts/{id}/publish`

with a post/service/draft ID from a location the viewer can access. The request would succeed.

**Impact:** Unauthorized approval and publishing of client content to Google Business Profile.

**Fix Applied:** Added `canApproveOrReject`, `canSubmitForReview`, and `canPublishRecommendation` checks in:
- `post-approval.service.ts` (submitPost, approvePost, rejectPost)
- `service-approval.service.ts` (submitService, approveService, rejectService)
- `review-draft.service.ts` (approveReviewDraft, rejectReviewDraft, publishReviewDraft)
- Posts publish route: `canPublishRecommendation`
- Services publish route: `canPublishRecommendation`

---

### C2. Changelog IDOR – Cross-Client Data Leakage

**Description:** `listChangesForUser` in `changelog.service.ts` accepted a `locationId` filter without validating that the user had access. An attacker could request changelog entries for any location ID.

**Exploitation:**
```
GET /api/changelog?locationId=VICTIM_LOCATION_UUID
```

**Impact:** Exposure of changelog history (approvals, publishes, edits) for other clients’ locations.

**Fix Applied:** Added `requireLocationForUser(locationId, userId)` before using `locationId` in the query.

---

### C3. OAuth Callback Session Mismatch (Token Theft Vector)

**Description:** `completeConnection` did not verify that the session user matched the user in the OAuth state. An attacker who obtained a victim’s authorization code (e.g., via phishing or intercept) could complete the OAuth flow with a forged state containing the attacker’s userId and connectionId, causing the victim’s Google tokens to be stored in the attacker’s connection.

**Exploitation:**
1. Attacker creates their own connection (initiates OAuth, gets connectionId Y).
2. Attacker obtains victim’s OAuth code (phishing, redirect manipulation).
3. Attacker crafts: `/api/google/callback?code=VICTIM_CODE&state=base64({userId:ATTACKER,connectionId:Y,nonce:...})`
4. When processed, the victim’s tokens are stored in the attacker’s connection.

**Impact:** Theft of Google Business Profile credentials.

**Fix Applied:** Added `sessionUserId` parameter to `completeConnection` and validated `state.userId === sessionUserId` before exchanging the code.

---

## 2. High Risk Issues (Remediated)

### H1. Posts Publish Route – No Role Check

**Description:** The posts publish route only checked location access, not publish permission.

**Fix Applied:** Added `canPublishRecommendation(session.user.role)` before allowing publish.

### H2. Services Publish Route – No Role Check

**Description:** Same as H1 for services.

**Fix Applied:** Added `canPublishRecommendation(session.user.role)` check.

---

## 3. Medium Risk Issues

### M1. Stub Routes Without Auth (Low Priority)

**Description:** `/api/settings/users`, `/api/settings/users/[id]`, `/api/approvals/pending`, `/api/audit/locations/[id]/run`, `/api/locations/[id]` return 501. They have no explicit auth in the handler, but middleware requires a valid session for non-public paths. If these routes are implemented later, auth must be added.

**Recommendation:** When implementing, use `requireAuth` and role checks.

### M2. No Rate Limiting on Login

**Description:** Credentials and Google sign-in have no rate limiting. Brute-force and credential stuffing are possible.

**Recommendation:** Add rate limiting (e.g., 5 attempts per IP per 15 minutes) for login endpoints.

### M3. No Rate Limiting on Sensitive APIs

**Description:** Approval, publish, and admin endpoints have no rate limiting.

**Recommendation:** For internal use, risk is lower; consider rate limits for admin and publish actions if abuse is a concern.

---

## 4. Low Risk / Best Practice Improvements

### L1. submitReviewDraft and submitService/submitPost

**Status:** submitPost and submitService now enforce `canSubmitForReview`. submitReviewDraft does not; it is lower risk because it only moves to "needs_review" and does not approve or publish.

### L2. Review submitReviewDraft for canSubmitForReview

**Recommendation:** Add `canSubmitForReview` to submitReviewDraft for consistency.

### L3. CORS

**Status:** Next.js default CORS is permissive for same-origin. If the app is embedded or accessed cross-origin, configure CORS explicitly.

### L4. Content-Security-Policy

**Status:** No CSP header is set. Consider adding a restrictive CSP.

---

## 5. Attack Scenarios

### Scenario 1: Malicious Employee Escalates Privileges

**Before fix:** A viewer could call `POST /api/posts/{id}/approve` and `POST /api/posts/{id}/publish` directly. They could approve and publish drafts without strategist/admin approval.

**Mitigation:** Role checks now block viewers from approve/publish. Only admin and strategist can approve and publish.

---

### Scenario 2: User Accesses Another Client’s Data via ID Manipulation

**Before fix:** Changing `locationId` in `GET /api/changelog?locationId=...` returned changelog for that location without ownership validation.

**Mitigation:** `requireLocationForUser` is called before using `locationId`, so only locations the user can access are queried.

---

### Scenario 3: OAuth Token Theft via Redirect Interception

**Before fix:** An attacker could use a victim’s OAuth code with a forged state to attach the victim’s Google account to the attacker’s connection.

**Mitigation:** `completeConnection` now verifies that `state.userId === session.user.id`. The session user must match the state.

---

## 6. Required Fixes Before Production

All critical and high findings have been fixed in this audit. Before production:

1. **Run migration:** `npx prisma migrate deploy` (for Phase 10 `is_active` column if not done).
2. **Set allowlist:** Configure `ALLOWED_EMAIL_DOMAINS` or `ALLOWED_EMAILS` for team-only access.
3. **Verify role checks:** Confirm posts, services, and review approval/publish enforce roles in your environment.
4. **HTTPS:** Ensure `NEXTAUTH_URL` uses https in production.

---

## 7. Optional Hardening Improvements

1. **Login rate limiting** – Reduce brute-force risk.
2. **CSRF tokens** – NextAuth handles sessions; evaluate CSRF tokens for non-API forms.
3. **CSP header** – Add Content-Security-Policy.
4. **Audit log UI** – Surface security events in admin.
5. **Session invalidation** – “Sign out everywhere” for compromised sessions.
6. **Add canSubmitForReview to submitReviewDraft** – Align with posts/services.

---

## Files Modified in This Audit

| File | Change |
|------|--------|
| `src/services/changelog/changelog.service.ts` | Validate locationId with requireLocationForUser |
| `src/services/posts/post-approval.service.ts` | Role checks on submit, approve, reject |
| `src/services/services/service-approval.service.ts` | Role checks on submit, approve, reject |
| `src/services/reviews/review-draft.service.ts` | Role checks on approve, reject, publish |
| `src/app/api/posts/[id]/approve/route.ts` | Pass session.user.role |
| `src/app/api/posts/[id]/reject/route.ts` | Pass session.user.role |
| `src/app/api/posts/[id]/submit/route.ts` | Pass session.user.role |
| `src/app/api/posts/[id]/publish/route.ts` | canPublishRecommendation check |
| `src/app/api/services/[id]/*/route.ts` | Pass role, canPublishRecommendation |
| `src/app/api/reviews/drafts/[id]/*/route.ts` | Pass session.user.role |
| `src/services/google/google-connection.service.ts` | Session validation in completeConnection |
| `src/app/api/google/callback/route.ts` | Pass session.user.id to completeConnection |
