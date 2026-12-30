> Historical guide — for current automation settings and GPU deployment, follow [AUTOMATION_ENABLED.md](AUTOMATION_ENABLED.md) and [GPU_PRODUCTION_SETUP.md](GPU_PRODUCTION_SETUP.md). Earlier disabled settings are not current production defaults.

# SP WORLDTECH AI Studio v6.1 — Authentication and checkout update

## What changed

- Google sign-in always uses the canonical HTTPS frontend callback, `/api/oauth/google`. A stale `GOOGLE_REDIRECT_URI` override can no longer abort login or select a different host.
- Google sign-in startup validates required configuration and returns a safe diagnostic code. Browser navigations return to the login or administrator portal instead of displaying raw JSON where possible. Server logs identify the failed stage without printing secrets, tokens, cookies or provider responses.
- Frontend `.env` and `.env.sample` now contain `PAYSTACK_PUBLIC_KEY` and `PAYSTACK_MODE`. The build writes only those two allowlisted settings to `dist/payment-config.json`. A public key is optional for the existing hosted redirect checkout; it is not used to directly call Paystack's API. No secret key is published to the browser.
- Checkout is initialized on the backend. The frontend checks payment mode consistency and only follows HTTPS Paystack checkout URLs. Payment confirmation remains server-side.
- The worker's accidentally duplicated backend environment template has been replaced by the worker-only template. A private database credential was removed from the backend sample. All bundled `.env` files contain placeholders, not operational private credentials.

## 1. Google Cloud OAuth client

In https://console.cloud.google.com/auth/clients select your Web application OAuth client. Set:

- Authorized JavaScript origins: `https://aistudio.spworldtech.com`
- Authorized redirect URIs: `https://aistudio.spworldtech.com/api/oauth/google`

In the **backend** Vercel project's Production environment variables set:

```dotenv
FRONTEND_URL=https://aistudio.spworldtech.com
BACKEND_URL=https://api.aistudio.spworldtech.com
GOOGLE_REDIRECT_URI=https://aistudio.spworldtech.com/api/oauth/google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
SESSION_SECRET=
AUTHORIZED_EMAIL=spworldtechtechnology@gmail.com
WORKER_URL=https://worker.aistudio.spworldtech.com
```

Use your newly rotated credentials, and a strong private session secret of at least 32 characters. Enter values without surrounding literal quotation marks in Vercel. Do not copy secrets to the frontend. Replacing a session secret signs out existing sessions. Preserve the encryption key used by existing encrypted social account records, or perform a controlled key migration before changing it.

The uploaded local backend `.env` lacked the Google client ID, secret and session secret. The deployed Vercel environment is separate and has not been inspected; the live failure's precise cause is unconfirmed.

## 2. Paystack configuration

Use sandbox/test mode first. Configure backend Production settings for the test deployment:

```dotenv
PAYSTACK_MODE=test
PAYSTACK_PUBLIC_KEY=
PAYSTACK_SECRET_KEY=
PAYSTACK_CURRENCY=NGN
USD_NGN_RATE=
```

Use a valid positive NGN/USD rate and the appropriate sandbox key pair. The rate can also be set by the administrator. The frontend requires only:

```dotenv
NODE_ENV=production
FRONTEND_URL=https://aistudio.spworldtech.com
BACKEND_URL=https://api.aistudio.spworldtech.com
PAYSTACK_MODE=test
PAYSTACK_PUBLIC_KEY=
```

Worker `PAYSTACK_MODE` must match the backend. Do not put `PAYSTACK_SECRET_KEY` in the worker or frontend. The existing hosted checkout uses server initialization and server verification, not a client-side payment API or Popup SDK. A public key is optional with hosted redirect checkout. No webhook was added in this update. Live payment processing has not been verified and must not be enabled until merchant eligibility, testing and reconciliation are confirmed.

## 3. Deploy the three projects

Use the existing GitHub repository and Vercel project root directories `worker`, `backend`, and `frontend`. Extract this package and merge it into your existing Git working tree, retaining `.git` and your secure local `.env` values. The supplied `.env` files are placeholder templates; do not overwrite working private configuration with placeholders.

PowerShell from the repository root:

```powershell
git check-ignore backend/.env frontend/.env worker/.env
git status --short
```

Review changes before staging. Check that no credentials are tracked, including in `.env.sample` files. Rotate exposed credentials; removing them from a new commit does not remove old Git history.

```powershell
git add .
git diff --cached --stat
git commit -m "Fix Google OAuth startup and add safe frontend Paystack configuration"
git push origin main
```

If your Vercel projects are connected to `main`, a push normally triggers deployments. Confirm the latest commit is deployed on each dashboard. After updating Vercel Production environment variables, redeploy the affected projects (worker, backend, frontend). The frontend embeds its public configuration at build time.

## 4. Verify login

Open https://aistudio.spworldtech.com/login.html and select Continue with Google. A correctly configured start endpoint returns a 303 redirect to Google. For a safe diagnostic without following the redirect:

```powershell
curl.exe -sS -o NUL -w "HTTP %{http_code}\n" https://aistudio.spworldtech.com/api/auth?action=start
```

If the status is 503, request the JSON error (do not share successful redirect headers, cookies or state values):

```powershell
curl.exe -sS https://aistudio.spworldtech.com/api/auth?action=start
```

Check the backend Vercel Logs for `[google-auth]` entries. `oauth-config` indicates environment settings, `oauth-state` indicates a missing/expired/invalid state, and `oauth-exchange` indicates the Google token exchange failed. Do not share private tokens or Google authorization codes.

The worker is unchanged except for its environment template. A visible worker landing page does not prove that the rendering daemon is active. Check its authenticated health endpoint before using media generation. Keep automation and live charges disabled during testing.

## 5. Local verification

Backend: 60/60 tests passed. Worker: 20/20 tests passed. Frontend: production build succeeded. These tests cover local/mocked flows only, not live Google, Paystack, MongoDB or Vercel daemon operation.
