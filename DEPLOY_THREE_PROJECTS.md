> Historical guide — for current automation settings and GPU deployment, follow [AUTOMATION_ENABLED.md](AUTOMATION_ENABLED.md) and [GPU_PRODUCTION_SETUP.md](GPU_PRODUCTION_SETUP.md). Earlier disabled settings are not current production defaults.

# SP WORLDTECH AI STUDIO — three-project deployment (v6.1 worker architecture)

This archive preserves the v6 frontend and backend API and adds a separately deployable `worker/` project for Vercel. Deploy the three directories as three distinct Vercel projects. The worker project contains a public HTTP gateway (authenticated control routes), and a private Vercel Daemon that processes jobs using FFmpeg/eSpeak. The gateway and daemon communicate via encrypted MongoDB RPC records; generated files are stored in MongoDB GridFS and served by short-lived signed URLs. The old `backend/worker/` source is retained for regression tests and legacy local operation only. Do not run it against the same production database concurrently with the new daemon.

## Prerequisites

- Node 22, npm, Git and the latest Vercel CLI.
- A Vercel plan appropriate to your workload and permitted use. Hobby is personal/noncommercial. Daemons are public beta and may have limited quotas. Verify access in your team before deployment. Vercel may require a paid plan for commercial use; no claim of unlimited free video generation is made.
- MongoDB Atlas reachable by both Vercel projects; account/database permissions for the application collections, TTL indexes, transactions and GridFS. Use dedicated least-privilege credentials and appropriately secured network access.
- Rotate the private credentials previously shared in chat. None of the uploaded secrets are included in the ZIP. Keep `.env` ignored by Git and use the Vercel Production Environment Variables UI. `.env.sample` contains public settings and blank credential fields; `.env` is a local template, not a production secret file.

## 1. Project names and directories

| Vercel project | Git root directory | Domain |
| --- | --- | --- |
| sp-ai-studio-frontend | frontend | aistudio.spworldtech.com |
| sp-ai-studio-backend | backend | api.aistudio.spworldtech.com |
| sp-ai-studio-worker | worker | worker.aistudio.spworldtech.com |

Use the same Git repository for all projects, with separate root directories. When deploying from each individual folder using the CLI, use the folder as deployment root; do not configure a nested root a second time. Each folder has a `vercel.json`, `package.json`, lockfile, `.env`, and `.env.sample`. Deploy with Node.js 22. The worker's Dockerfile installs FFmpeg, eSpeak and fonts. The worker's `vercel.json` registers the Daemon plus the HTTP gateway rewrites. The public root page does not prove the daemon is running.

## 2. Local checks and Git

Extract the archive to a clean working directory. Back up your current repository and environment configuration before merging. Do not overwrite secret files with templates. From PowerShell:

```powershell
cd C:\Users\USER\SP_AI_Studio
cd backend
npm.cmd ci
npm.cmd test
cd ..\worker
npm.cmd ci
npm.cmd test
cd ..\frontend
npm.cmd ci
npm.cmd run build
cd ..
git status --short
git check-ignore backend/.env frontend/.env worker/.env
```

Review `git diff` and ensure all private files are ignored. If `.env` files were previously tracked, untrack them without deleting your local copies, rotate any credentials that were committed and remove exposed history as appropriate. Then stage reviewed files and commit/push your changes. For example:

```powershell
git add backend frontend worker DEPLOY_THREE_PROJECTS.md V61_TEST_RESULTS.txt
git diff --cached --stat
git commit -m "Add independently deployable Vercel media worker"
git push origin main
```

## 3. Configure each project in the Vercel dashboard

Open https://vercel.com/new. Import your repository for each project, or open the two existing projects and create only the third. Set the appropriate root directory. For Git-based deployment set framework preset Other and Node 22; the checked-in `vercel.json` defines build/output commands. The backend and worker use `public` for static pages and API Functions for dynamic routes. The frontend builds to `dist`. For the worker, verify that the production deployment recognizes `media-worker` under Daemons. The daemon has one instance in `iad1`; do not scale up without redesigning the operator processing loop.

In **Settings > Environment Variables** add variables from the matching `.env.sample` (Production environment). Values are shared only where needed. Never set private secrets in frontend variables.

**Shared backend and worker values (must match):**
- `MONGODB_URI`, `MONGODB_DB=sp_ai_studio`, `STORAGE_MODE=mongodb`
- `WORKER_TOKEN` (new high-entropy secret of at least 32 characters), `CONNECTION_ENCRYPTION_SECRET` (new high-entropy secret; existing encrypted records must be migrated or reauthorized after rotation)
- `PAYSTACK_MODE=live` (v7.2 production requirement; keep all three projects aligned. An eligible merchant representative must configure and verify production payment credentials before accepting customers.)
- `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_IMAGE_MODEL` if a supported image model is enabled
- YouTube/TikTok application credentials where required; leave missing providers disabled.

**Backend only:** use the backend template. `WORKER_URL=https://worker.aistudio.spworldtech.com`; `GOOGLE_REDIRECT_URI=https://aistudio.spworldtech.com/api/oauth/google`; `FRONTEND_URL=https://aistudio.spworldtech.com`; `BACKEND_URL=https://api.aistudio.spworldtech.com`. Configure fresh Google OAuth client secret, session secret, Meta app secret, cron secret, eligible Paystack test credentials, exchange rate and Azure Translator credentials as required. Do not set fixed Facebook or Instagram account IDs/tokens. The backend template retains some legacy worker settings for existing regression tests; the new worker project is authoritative for rendering switches.

**Worker only:** `PORT=10000`, `DATA_DIR=/tmp/studio-media`, `WORKER_CLOUD=true`. `PERSONAL_GENERATE=false`, `WORKER_GENERATE=false`, `AUTO_PUBLISH=false`, `WORKER_DAILY_SCHEDULE=false` initially. Set worker-side provider credentials from the template, not Google sign-in, Paystack secret or Azure credentials. Do not expose account tokens in env. Set `YOUTUBE_VISIBILITY=private` and `YOUTUBE_MADE_FOR_KIDS=false` as initial defaults; set the audience accurately during review. Operator account records are loaded by the worker; creator account records are kept separate.

**Frontend only:** `NODE_ENV=production`, `FRONTEND_URL`, `BACKEND_URL`. No private secrets. The existing API proxy targets the backend domain.

## 4. Add domains and DNS

In each project select Settings > Domains, add the matching domain, and follow Vercel's exact instructions for the DNS records. In Truehost use the CNAME or other record Vercel displays (do not guess the target). Remove conflicting records only after confirming they are not needed. Wait for DNS/HTTPS status to be valid. Production custom domains must be reachable by the clients that use them; keep the worker's own bearer authentication enabled. Deployment protection can block backend-to-worker requests if the custom production domain is protected.

## 5. Deploy one by one

Recommended order: worker, backend, frontend. For Git integration deploy from each project's Deployments tab after adding environment variables, or use the CLI from the local folders. For CLI use the already configured projects, link to the correct project and scope (replace scope if different). If the Git root is already set to a subdirectory, run the deployment from the repository root instead, after linking the appropriate project; do not combine a subdirectory deployment with a duplicate root setting.

```powershell
npm.cmd install -g vercel@latest
vercel.cmd whoami
# For CLI-only deployments with each linked project root set to the folder being uploaded:
cd C:\Users\USER\SP_AI_Studio\worker
vercel.cmd link --project sp-ai-studio-worker --scope austine77s-projects
vercel.cmd deploy --prod
cd ..\backend
vercel.cmd link --project sp-ai-studio-backend --scope austine77s-projects
vercel.cmd deploy --prod
cd ..\frontend
vercel.cmd link --project sp-ai-studio-frontend --scope austine77s-projects
vercel.cmd deploy --prod
```

Check the worker production deployment's Daemon status and logs. The expected log includes `Vercel worker daemon ready`. A preview deployment will not run the daemon by default. A deployed gateway without an active daemon is not sufficient.

## 6. Smoke test before enabling generation

Open `https://worker.aistudio.spworldtech.com/health` in a browser. Expected HTTP 401 JSON `{"error":"Unauthorized"}` means the gateway is responding, not that rendering works. To test the daemon heartbeat use a secure local environment variable containing the new token (do not paste it in a command or share it):

```powershell
Invoke-RestMethod -Uri 'https://worker.aistudio.spworldtech.com/health' -Headers @{Authorization="Bearer $env:WORKER_TOKEN"}
```

Expected response includes `storage: mongodb`, `connected: true` and a recent `heartbeat`. 503 means the daemon is missing/unready, a required variable is missing, or the database is unavailable; check logs. 404 means domain or gateway routing is incorrect. 401 on authenticated call means the token or deployment protection needs checking.

In Google Cloud Console, set authorized JavaScript origin `https://aistudio.spworldtech.com` and redirect URI `https://aistudio.spworldtech.com/api/oauth/google` for the actual Web client. Sign in as admin and test configuration. Test social authorization and disconnection on approved accounts. Use provider-required application reviews and correct permissions.

After successful heartbeat and provider setup, set `PERSONAL_GENERATE=true` on the **worker**, redeploy worker and test a small admin render. Confirm generated media appears and plays/downloads through signed gateway URLs after a worker restart. Test Paystack in test mode, wallet credit, product prices and ownership isolation. Keep auto publishing disabled until every platform and disclosure is verified. Turn on `WORKER_GENERATE` only for operator generation; use `WORKER_DAILY_SCHEDULE=true` for the worker's scheduler and leave backend `AUTO_GENERATE=false` to use one scheduler. Publishing still requires review/approval. Actual quotas and provider limits apply. Do not assume all 50 daily jobs will be completed or posted.

## 7. Limitations / migration notes

- This is a locally tested deployment candidate, not a confirmed production deployment. No live Vercel, MongoDB, Docker build, Google/Meta/Paystack/AI provider test was performed here. The new gateway/daemon/GridFS flow still requires a real staging integration test. Current Vercel beta capabilities and limits: https://vercel.com/docs/daemons and https://vercel.com/docs/functions/limitations.
- MongoDB GridFS is durable but consumes database storage; videos can quickly exhaust a free database. Add a retention/deletion policy and capacity plan before heavy use. Local daemon filesystem is temporary. Existing files from the legacy worker are not automatically migrated; back them up and handle existing jobs before switching. Interruptions during a personal render may require manual reconciliation; publishing attempts with uncertain outcomes require manual review. Do not run two legacy workers on the same DB.
- This change does not implement missing per-user automatic publishing, new AI provider models, Paystack webhooks/reconciliation, or additional platform disclosures beyond v6. TikTok retains draft submission and operator publishing retains review gates. Payment mode defaults to sandbox. A commercial deployment needs appropriate hosting and eligible merchant account requirements.
- API request limits, signed URL expiry and streaming limits still apply. Use short videos for initial validation. Large media and heavy workloads may need dedicated object storage/CDN and capacity upgrades. No paid service is purchased by this code or guide.
