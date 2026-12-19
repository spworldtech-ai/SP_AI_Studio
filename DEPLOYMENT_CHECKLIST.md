# SP WorldTech AI Studio — homepage and sign-in update

## What changed
- Responsive navigation and sign-in button, no page-wide horizontal scrolling in the tested layouts. Menu collapses on smaller screens.
- Original artwork and visual palette retained. New square logo, browser icon and application manifest. These are branding assets, not a claim that an offline PWA is installed.
- The protected dashboard also uses the new logo. The designated administrator email, signed sessions, CSRF and PKCE are retained. Creator login is open to verified Google accounts; backend admin authorization remains mandatory.
- Production sign-in runs on the frontend origin. Static local previews and alternate preview hostnames direct sign-in to the production domain so the state cookie and Google callback use the same origin.
- The backend API is reverse-proxied by frontend/vercel.json. Frontend portal shells are built as static HTML, and private data is fetched only through authorized APIs. No browser access to the worker token or secrets.

## Mandatory Google Cloud configuration
Open https://console.cloud.google.com/auth/clients and edit the Web application OAuth client whose ID is configured on the backend. Add the following exact values, then save:

Authorized JavaScript origin: `https://aistudio.spworldtech.com`

Authorized redirect URI: `https://aistudio.spworldtech.com/api/oauth/google`

The screenshot's `redirect_uri_mismatch` is a Google OAuth client setting error. Do not enter the backend domain for this login callback. Do not add a trailing slash or query string. If the deployed redirect differs, verify the backend FRONTEND_URL and that the deployed OAuth client ID matches the client edited in Google Cloud. The frontend and backend must be deployed separately, with the backend production settings including `FRONTEND_URL=https://aistudio.spworldtech.com`, existing GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET and authorization settings. Do not replace secrets. If the consent screen is in testing, use the existing authorized test user. This update cannot edit Google Cloud or Vercel account settings.

## Build and run on Windows
```powershell
cd C:\Users\USER\SP_AI_Studio\backend
npm.cmd install
npm.cmd test
npm.cmd run db:check
cd ..\frontend
npm.cmd install
npm.cmd run build
npx.cmd serve dist --listen 3000
```
Local preview: http://localhost:3000 (sign-in opens the production domain).

## Production deployment
Deploy `backend/` first to its existing Vercel project at `https://api.aistudio.spworldtech.com`, then `frontend/` to its existing project at `https://aistudio.spworldtech.com`. Use Node 22 and confirm domain assignment and environment variables in the respective projects. The persistent rendering worker remains separate. Do not start automatic publishing until MongoDB, account authorization and quotas are verified. Do not deploy the repository root.

After deployment, from frontend run `npm.cmd run check:live`. This checks the public homepage health, API session rejection, OAuth redirect URI, state-cookie headers, branding asset and anonymous administrator API guard. It does not exchange a Google authorization code, sign in or verify live MongoDB. Complete one real sign-in yourself using the existing authorized account.

## Private configuration
This full project retains frontend/.env and backend/.env byte-for-byte. Redundant environment files were removed; the worker loads backend/.env. Both .env.sample templates contain safe settings only. Keep the ZIP private; never commit actual .env files. Existing credentials were present in the old backend sample: rotate exposed credentials securely in their respective providers, coordinating session and connection-encryption key changes with existing sessions and encrypted records.
