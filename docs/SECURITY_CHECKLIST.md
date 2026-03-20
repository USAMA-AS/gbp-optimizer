# Phase 10: Security Checklist for Production

## Pre-Deployment

### Environment Variables
- [ ] `NEXTAUTH_SECRET` – 32+ chars, cryptographically random
- [ ] `NEXTAUTH_URL` – Full URL (https) in production
- [ ] `DATABASE_URL` – Secure connection string, no credentials in logs
- [ ] `TOKEN_ENCRYPTION_KEY` – 32+ chars for AES-256, separate from NEXTAUTH_SECRET
- [ ] `ALLOWED_EMAIL_DOMAINS` or `ALLOWED_EMAILS` – Configure for team-only access (comma-separated)
- [ ] `GMB_CLIENT_ID`, `GMB_CLIENT_SECRET`, `GMB_REDIRECT_URI` – GBP OAuth (if used)
- [ ] AI provider keys – Stored in env, never committed

### Secrets
- [ ] No secrets in source control
- [ ] Rotate NEXTAUTH_SECRET and TOKEN_ENCRYPTION_KEY periodically
- [ ] Use different secrets per environment (dev/staging/prod)

### Access Control
- [ ] Allowlist configured: `ALLOWED_EMAIL_DOMAINS=yourdomain.com` or `ALLOWED_EMAILS=user@x.com,...`
- [ ] Admin users assigned appropriate roles
- [ ] Disabled users: set `isActive: false` via Admin > Users

## Runtime

### HTTPS
- [ ] App served over HTTPS in production
- [ ] NEXTAUTH_URL uses https://

### Session
- [ ] Session maxAge: 8 hours (internal tool)
- [ ] NextAuth uses secure cookies when NEXTAUTH_URL is https

### Database
- [ ] DB user has minimal required privileges
- [ ] Connection uses SSL in production
- [ ] Backups configured and tested

### Logging
- [ ] Security events logged: login, approval, publish, connection changes
- [ ] No secrets/tokens in logs (security-logger redacts)
- [ ] Log level: info in production

## Post-Deployment

### Verify
- [ ] Login requires auth
- [ ] Unauthorized users redirected to /login
- [ ] Allowlist blocks non-team emails (if configured)
- [ ] Admin routes require admin role
- [ ] Security headers present (X-Frame-Options, X-Content-Type-Options, etc.)

### Monitoring
- [ ] Review security logs for anomalies
- [ ] Alert on repeated LOGIN_FAILURE / LOGIN_DENIED

## Remaining Risks / Future Improvements

1. **Rate limiting** – Login endpoint has no rate limit; consider adding for brute-force protection.
2. **Audit log UI** – Security events are logged but not surfaced in admin; add view if needed.
3. **CSRF** – NextAuth handles session; forms use same-origin; consider CSRF tokens for non-API forms if expanded.
4. **Token rotation** – TOKEN_ENCRYPTION_KEY rotation requires re-encrypting stored tokens.
5. **Session invalidation** – No "sign out everywhere"; consider adding for compromised sessions.
