# Current configuration: automatic generation and approved publishing enabled

Read [AUTOMATION_ENABLED.md](AUTOMATION_ENABLED.md) and [GPU_PRODUCTION_SETUP.md](GPU_PRODUCTION_SETUP.md) first. These supersede all earlier deployment instructions, including historical instructions below that recommend disabling automation or running the older CPU daemon. All four automation switches are true in the private backend/worker files and samples. No actual GPU readiness or live deployment is claimed.

# Version 9.0.0 — deployment candidate

Read [V90_PRODUCTION_VIDEO_README.md](V90_PRODUCTION_VIDEO_README.md) for genuine video provider setup, limitations, and acceptance checks. Older release notes are historical and do not describe current video behavior.

# Current release: v7.6.0

Read [V76_MEDIA_AND_ACCESS.md](V76_MEDIA_AND_ACCESS.md) for current pricing, trial and media changes. Use the existing frontend, backend and worker deployment settings. Older notes below are historical.

# Current release: v7.2.0

Read [V72_PRODUCTION_RELEASE.md](V72_PRODUCTION_RELEASE.md) for the current live configuration, launch gates, and limitations. Older upgrade documents are historical.

> **Manual deployment:** Read [MANUAL_VERCEL_DEPLOYMENT.md](MANUAL_VERCEL_DEPLOYMENT.md) first. Import the same GitHub repository twice with root directories `backend` and `frontend`. Do not deploy the repository root.

# Cinematic homepage integration — 19 December 2026

The production homepage is `frontend/index.html`. It uses original local WebP artwork, the existing `/api/auth?action=start` Google OAuth route, separate frontend `admin.html`, `dashboard.html`, `login.html`, and `register.html` pages, plus same-origin backend API rewrites. The public gallery contains labeled illustrations, not real job records; actual video jobs, playback, account configuration and metrics remain inside the authenticated dashboard. Verified Google accounts may register as creators; only the designated email has admin access. The daily scheduler uses the 25% preaching / 25% Bible stories / 50% technology plan; the two gospel groups alternate the extra job when necessary. Manual gospel and Bible story creation shortcuts are available in the dashboard.

## Production setup (required)
- Deploy the `backend/` and `frontend/` directories as separate Vercel projects; the repository root is an orchestration shell and its Vercel build is intentionally blocked. Root `npm run build` creates a local static preview only. See [UPGRADE_5_1.md](UPGRADE_5_1.md) for current feature limits and setup.
- Attach `aistudio.spworldtech.com` to the frontend project and `api.aistudio.spworldtech.com` to the backend project in Vercel; configure DNS using the records Vercel supplies and confirm HTTPS. The frontend rewrites are already set to the intended backend origin.
- Set backend hosted `FRONTEND_URL=https://aistudio.spworldtech.com` and frontend hosted `BACKEND_URL=https://api.aistudio.spworldtech.com`; preserve all existing hosted secrets and worker settings. The local `.env` origin fields have been aligned; no credential values were replaced. Google OAuth callback must be registered exactly as `https://aistudio.spworldtech.com/api/oauth/google`. Keep previous callback URLs if still using previous domains. Update other enabled providers' callback registrations to the new frontend origin as needed. Sign-in uses same-origin cookies through the frontend rewrite, not direct cross-origin browser calls.
- Run `npm --prefix frontend run build` and `npm --prefix backend test`. Open the deployed HTTPS frontend, sign in with the existing authorized Google account, verify dashboard, check configuration and preview one video before enabling automation. Live Google authentication, DNS, hosted worker, MongoDB and external publishing have not been tested in this integration.
- This private archive contains the uploaded local environment files. Do not share it or commit `.env` files. Rotate any credentials that have been exposed and do not overwrite production credentials with local placeholders.

---

# SP WORLDTECH AI Studio — local rendering edition

This is a real Node.js / MongoDB application. Gemini generates structured narration and scene titles; FFmpeg and eSpeak render MP4 video and speech locally on the worker. No mandatory paid generative-video service. Image uploads are optional still backgrounds; no photorealistic motion, character rigging, Blender/Remotion pipeline or multi-character lip sync is implemented. Long durations are experimental and may exceed model output, memory, disk or provider limits. The default is 30-second scenes, 720×1280 at 24 fps. The daily target is 50 jobs, not guaranteed successful renders or uploads. No production mock data; test doubles are confined to tests.

## Deploy
1. Preserve existing production environment variables. The `.env` files are private local configuration and `.env.sample` files document the required variable names. Do not commit `.env` or the archive. Existing nonempty credentials were retained; rotate any exposed secrets before going live. Use the same WORKER_TOKEN in both API and worker, and preserve CONNECTION_SECRET for existing encrypted account records. Existing Vercel project variables do not automatically propagate to new projects or Render.
2. Worker: create a Docker web service with root `backend`, Dockerfile path `worker/Dockerfile` (build context `backend`). It installs FFmpeg, eSpeak and fonts. Set worker variables from `backend/.env.sample`, including MongoDB URI, token, Gemini key and any relevant OAuth settings. Use port 10000 and persistent writable volume `/data` (set DATA_DIR=/data). Without persistent media storage, generated files will be lost on redeploy. The worker stores jobs and encrypted social connections in MongoDB, video bytes on disk. Run exactly one worker instance. Set WORKER_GENERATE=true after verification. WORKER_DAILY_SCHEDULE=true enables daily schedule once a configured account is present. AUTO_PUBLISH=true permits reviewed submissions; TikTok is draft-only. Keep automatic generation disabled until ready. A persistent volume or sufficient worker resources may cost money.
3. Vercel backend: import repository with root `backend`, Other framework, Node 22, default build/install. Set `backend/.env.sample` variables in project settings. WORKER_URL must be the actual HTTPS worker origin. FRONTEND_URL must be the actual frontend origin. No listening port for Vercel Functions. Leave AUTO_GENERATE=false if worker scheduling is enabled. Deploy.
4. Frontend: from `frontend`, run `npm run configure:backend -- https://ACTUAL-BACKEND.vercel.app`, commit the resulting `frontend/vercel.json`, then deploy the frontend root to Vercel (Other, npm run build, output dist). Set BACKEND_URL in frontend environment for consistency. Preconfigure rewrites before deploying; do not rely solely on a build-time rewrite. No private keys in frontend.
5. Google OAuth authorized redirect: `https://aistudio.spworldtech.com/api/oauth/google`; YouTube OAuth redirect: `https://aistudio.spworldtech.com/api/oauth/youtube`; Meta/TikTok redirects use `/api/oauth/meta` and `/api/oauth/tiktok` on the actual frontend origin. All verified Google accounts can sign in as creators. Only the verified email spworldtechtechnology@gmail.com has administrator access. Connect eligible authorized social accounts, then use Check server configuration and queue a render. Configuration presence does not prove provider authorization. Google/TikTok/Meta review and consent requirements still apply. Review actual clips before publication. TikTok exports omit the app-added branding; TikTok drafts require completion. The uploader limits files to 30 MB for Meta and TikTok and 128 MB for YouTube; larger files must be downloaded for manual submission.

## Local checks
Backend: `npm ci`, `npm run env:sync`, `npm run env:check`, `npm test`, `npm run db:check`. Worker: `npm run worker` (Linux with ffmpeg, espeak and DejaVu fonts, or Docker). Frontend: `npm run build`. Vercel production login requires deployed HTTPS endpoints. No live API calls were made in the upgrade tests. Local test suite includes an actual 15-second narrated MP4, auth and storage tests, and isolated provider mocks. No fake credentials or output are used in production. The dashboard reports provider submissions separately from confirmed publication.

## Consolidated environment configuration
The backend `.env` and `.env.sample` contain the complete requested variable groups, including explicit Facebook and Instagram destination credentials. The API and worker use the single backend/.env locally; hosted environment variables override local files for the worker. The only configuration files are frontend/.env, frontend/.env.sample, backend/.env and backend/.env.sample. Root npm run env:init initializes both directories without overwriting existing files. Backend npm run env:sync adds only missing template settings and never regenerates credentials. `CONNECTION_ENCRYPTION_SECRET` is an alias of the existing `CONNECTION_SECRET` and must match the encryption key already used for stored accounts. The frontend has only public `NODE_ENV`, `FRONTEND_URL` and `BACKEND_URL`. The intended backend origin is now `https://api.aistudio.spworldtech.com`; verify it is attached to the backend project before deploying. This updates the local frontend environment and Vercel rewrites. The production serverless API does not listen on port 10000; the persistent worker does. Keep existing production keys on Vercel and supply the matching required worker variables to its host. Do not overwrite existing hosted credentials with blank local values or newly generated local secrets. Automatic generation and publishing are disabled pending live verification.

## Latest reliability update
See [V71_RELIABILITY_REVIEW.md](V71_RELIABILITY_REVIEW.md) for the current v7.1 behavior and verification checklist. Older release notes describe historical behavior.

## GPU production deployment
Use [GPU_PRODUCTION_SETUP.md](GPU_PRODUCTION_SETUP.md) for the new GPU worker and gateway-only Vercel architecture. Older CPU daemon deployment instructions are historical.
