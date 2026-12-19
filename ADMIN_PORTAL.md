# Separate frontend portals

Production routes:
- `/admin.html` — administrator sign-in and administrator dashboard. The Google OAuth state carries the administrator intent. A regular verified account is rejected from this flow. Only the fixed designated email is accepted by all administrator APIs.
- `/login.html` and `/register.html` — creator login/registration through Google.
- `/dashboard.html` — creator dashboard; private data is fetched after a verified session. Admin may open this dashboard for no-platform-charge multimedia generation.
- `/studio.html` — legacy creator redirect preserving query string and fragment.

All HTML, styling and browser JavaScript are physically under `frontend/`. HTML shells are public static files, not a security boundary. The backend independently checks each protected API; user records, payment records, account tokens, pricing updates and generation management are not embedded in HTML. The old backend dashboard handlers redirect to the new portal URLs. Google callback remains `/api/oauth/google` on the frontend origin; existing consent screen and authorized redirect must be correct. Deploy backend and frontend together, backend first. Do not deploy the legacy repository root.

Exactly four environment files remain. Actual frontend/.env and backend/.env are unchanged from the previous complete ZIP. Existing nonempty settings are retained; blank settings are not fabricated. Payment implementation is sandbox-only and requires test keys. Do not reuse exposed live payment or Azure credentials. The designated adult/business operator should rotate them and configure services securely. Azure key, Paystack test keys and USD checkout rate remain unconfigured in this archive. Existing callback value `/studio.html` remains compatible, and the application uses `/dashboard.html` for new test checkouts. Never publish private env files or this ZIP.

Run `npm --prefix backend test`, `npm test`, `npm --prefix frontend run build`. After deploying, `npm --prefix frontend run check:live` checks production public routes, OAuth redirect and anonymous admin API denial. Live login, MongoDB, provider services and production worker require separate verification. Payment is test-only, and live reconciliation, webhook support and production security review remain outstanding. The existing video generation and scheduling constraints in CREATOR_UPGRADE.md still apply.
