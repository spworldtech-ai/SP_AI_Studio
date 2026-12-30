> Historical guide — for current automation settings and GPU deployment, follow [AUTOMATION_ENABLED.md](AUTOMATION_ENABLED.md) and [GPU_PRODUCTION_SETUP.md](GPU_PRODUCTION_SETUP.md). Earlier disabled settings are not current production defaults.

# Manual GitHub → Vercel deployment

This is the full corrected project. Use the Vercel website, not Vercel CLI deployment commands. Keep the archive private: actual `.env` files are retained. Rotate previously exposed credentials before using them. Payment remains sandbox-only.

## 1. Extract and push

Extract to a clean `SP_AI_Studio` directory (do not merge over old `backend/api/oauth/` files). The Git repository root must contain `frontend/` and `backend/` directly. Do not upload `.env`, generated `dist/`, archives, or local worker data. The root `.gitignore` and per-project `.vercelignore` files exclude these. `node scripts/check-git-secrets.js` checks the staged Git index against local sensitive values and blank sample fields without logging secrets. It is an additional check, not a comprehensive secret scanner. Review staged changes before committing. Push to the existing GitHub `main` branch without force.

## 2. Backend project in the Vercel website

Open https://vercel.com/new and import `spworldtech-ai/SP_AI_Studio`. Use the existing backend project if already present, or create a distinct project if needed. Choose **Edit Root Directory → backend**, not `./`. Choose Other framework. The committed backend/vercel.json explicitly skips the build command, sets Output Directory to `public` (only public health and index), and installs dependencies via `npm ci --no-audit --no-fund`. Node 22.x is specified in package.json. Do not override these settings with frontend settings. The cron remains once daily; existing automation defaults are disabled. There are 12 API entry-point files; the three social OAuth callbacks share one entry point, retaining their original public URLs through rewrites. The Google callback and existing admin checks remain unchanged.

Configure production backend environment variables via the Vercel project settings, using rotated secrets; do not upload a private file to GitHub or overwrite existing working secrets with blank values. In particular `FRONTEND_URL=https://aistudio.spworldtech.com`, `BACKEND_URL=https://api.aistudio.spworldtech.com`, MongoDB URI/DB, Google OAuth ID/secret, session secret, cron secret, worker URL/token, and other provider settings as needed. Paystack remains test mode. The worker must be hosted separately. Deploy and wait for **Ready**. Attach `api.aistudio.spworldtech.com` to the backend project and verify DNS. `/health.json` is a static deployment marker, not a database or worker check.

## 3. Frontend project in the Vercel website

Import the same repository again, choosing **Edit Root Directory → frontend**, Other framework, Node 22.x, `npm run build`, output `dist`. The committed configuration already sets the build, output, dependency installation, and API rewrite. Add only these public production environment variables:

```
NODE_ENV=production
FRONTEND_URL=https://aistudio.spworldtech.com
BACKEND_URL=https://api.aistudio.spworldtech.com
```

Deploy and attach `aistudio.spworldtech.com`. Do not use the root `./` for either project. The root build intentionally stops on Vercel to prevent deploying obsolete APIs. If the intended backend domain changes, use the existing `npm --prefix frontend run configure:backend -- https://new-backend.example` command locally, commit the new frontend rewrite, and configure the matching Vercel variable before importing; the build no longer rewrites the config after Vercel has read it.

## 4. Verify

From the repository root: `npm.cmd --prefix frontend run check:live`. Google Cloud OAuth client must have the exact authorized redirect URI `https://aistudio.spworldtech.com/api/oauth/google` and the frontend JavaScript origin. Check live admin login, user login, MongoDB and worker separately. Test-only payment integration and external services still require configuration. Vercel Hobby is for personal/non-commercial use and organization repository Git integration may require an eligible plan. See https://vercel.com/docs/limits and https://vercel.com/legal/terms. Production commercial operation requires an appropriate hosting plan and eligible account holder.

## Verification performed on the ZIP

43 backend tests and 15 root tests passed on Node 22.16.0, including new deployment checks and shared callback authorization tests. Frontend normal and Vercel-mode builds passed. Backend API source count is 12. No live deployments or external credential checks were performed. Backend npm ci offline was blocked by packages missing from the local npm cache; frontend npm ci offline passed. The pre-existing private environment values are unchanged. Do not treat mocked provider tests or static health output as live service verification.
