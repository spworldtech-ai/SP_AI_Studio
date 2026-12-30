> Historical guide — for current automation settings and GPU deployment, follow [AUTOMATION_ENABLED.md](AUTOMATION_ENABLED.md) and [GPU_PRODUCTION_SETUP.md](GPU_PRODUCTION_SETUP.md). Earlier disabled settings are not current production defaults.

# SP WORLDTECH AI Studio — social and creator repair

Based on the Google Login / Paystack v6.1 archive. The frontend, backend and worker remain separate. No production deployment or live provider request was performed.

## Changes

- Four consistent branded connection buttons on both administrator and creator dashboards, linked to official authorization routes. Meta buttons share one Facebook Login flow. Both dashboards show connected accounts and pending Page selection.
- Correct admin multi-Page OAuth return route. Distinguish no Pages, missing linked Instagram, denied/expired authorization and worker storage failure. OAuth state remains signed and owner-bound. User credentials remain encrypted per owner; admin operator credentials remain encrypted on the worker. No globally shared user token is imported. A Facebook Page token can be reused for its authorized linked Instagram professional account, not unrelated accounts.
- Optional `META_CONFIG_ID` for a compatible Facebook Login for Business configuration that returns a user access token usable with the `/me/accounts` flow. Leave it empty for the existing standard Facebook Login flow. Use only approved permissions. A system-user-token-only configuration may require a different asset-discovery flow, not included here.
- New Gemini text/script product, with explicit consent and owner-bound results. Existing image and illustrated video products show inline previews, safe provider errors, automatically refreshed jobs, product-aware inputs and clearer unavailable states. Image generation uses a separately configurable model. No new photorealistic video model or original music synthesis is added; music videos use supplied authorized audio.
- Worker heartbeat reports generation readiness, media tools and payment namespace. Creator API checks worker readiness before accepting a new generation or opening direct checkout. Text jobs no longer need an MP4 or image output. Admin manual generation is allowed by PERSONAL_GENERATE independently of automatic scheduling. Existing paid/administrator access rules and review-before-publishing remain. Existing user-level automatic publishing is still not implemented.
- Frontend accepts literal quotes around valid Paystack mode values without accepting arbitrary values or mismatched keys. Payment test/live namespaces remain distinct. The package defaults to test; existing hosted settings are not changed.
- Root worker and database-check scripts now point to the independent worker folder. No secrets are bundled.

## Before testing on the deployed site

The worker and backend must be on compatible versions; a new backend will deliberately refuse new creator jobs if an older worker does not report readiness. In Vercel, check the actual worker Daemon is running, not just the HTTP gateway. Use the same MongoDB database, worker token, connection encryption secret and payment mode on backend and worker. Use newly rotated credentials, never the credentials previously exposed in chat. Keep automatic publishing disabled while testing.

Worker settings (also see worker/.env.sample):

```
PERSONAL_GENERATE=true
GEMINI_API_KEY=YOUR_PRIVATE_REPLACEMENT_KEY
GEMINI_MODEL=gemini-2.5-flash
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
WORKER_GENERATE=false
WORKER_DAILY_SCHEDULE=false
AUTO_PUBLISH=false
```

Choose models actually available to the eligible provider account. The configured Gemini image model is a legacy but documented native image model; it may require billing/quota and may not be available in all accounts. If image calls fail, the job will show the safe HTTP status instead of a generic error. Video rendering depends on the existing Docker FFmpeg/eSpeak tools.

Meta configuration: app domain `spworldtech.com` (add `aistudio.spworldtech.com` and `api.aistudio.spworldtech.com` where the console permits), website `https://aistudio.spworldtech.com/`, exact callback `https://aistudio.spworldtech.com/api/oauth/meta`. Ensure the backend META_APP_ID corresponds to the exact configured app. Complete Meta app review/permission and eligible account requirements. Instagram must be a professional account linked to the Facebook Page for this flow. Users select their own authorized Page; do not set META_PAGE_ACCESS_TOKEN in the frontend or share it across users.

Verify the admin uses the free multimedia workspace for text, image and illustrated video tests. Users require a priced product and verified wallet/checkout. Test payments in sandbox under the eligible account holder before live use. Existing local and hosted ENV values are not automatically updated by the archive. No manual deployment commands are included here.

## Tests

Node 22, frontend build, backend and worker suites. Provider calls in the new tests are mocked; local FFmpeg conversion and video render tests use actual binaries. Live Google login, Meta login, actual image/text provider access, worker Daemon Docker deployment and live payment processing are not verified. Jobs interrupted mid-render may still require operator reconciliation; do not claim production readiness from local tests alone.
