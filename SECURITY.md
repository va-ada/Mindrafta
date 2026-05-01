# Security

## Reporting a vulnerability

If you find a security issue in Mindrafta, please email the maintainer directly at the address in the repo's commit history rather than opening a public issue. We aim to acknowledge reports within seven days.

## Secrets handling

`mindrafta-backend/.env` and `mindrafta-frontend/.env` are listed in every relevant `.gitignore`. They must contain only your local credentials and **must never be committed**. The provided `.env.example` files are the canonical templates.

If a real key is ever pushed to the public repo:

1. **Rotate it immediately** at the provider's dashboard. GitHub's secret scanning may or may not catch it; assume it is compromised the moment it is public.
2. Force-push with the leaked file removed (`git filter-repo --invert-paths --path mindrafta-backend/.env`), or rewrite history with `git filter-branch`.
3. Notify any collaborators so their checkouts don't keep the leaked file alive.

## Dependencies

Run `npm audit` in each subproject before publishing a release. Critical findings should be patched within seven days; high within thirty.

## Defaults

- `JWT_SECRET` must be at least 32 characters. The server refuses to start without one.
- Bcrypt cost factor is 10 for password hashes (industry-standard for interactive logins).
- CORS in production only allows the explicit `FRONTEND_URLS` list.
- HTTPS redirect is enforced when `NODE_ENV=production` and `x-forwarded-proto !== 'https'`.

## What this app does *not* do

- It does not encrypt notes at rest beyond MongoDB's defaults. Don't paste medical, legal, or financial PII into Mindrafta.
- It does not provide audit logs of who viewed which note inside a shared classroom.
- It does not implement 2FA. If you deploy this for real users, add it.

## Disclosure timeline

We follow a 90-day coordinated disclosure: 7 days to acknowledge, up to 90 days to fix and release before the report becomes public.
