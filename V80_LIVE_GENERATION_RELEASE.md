# SP WorldTech AI Studio 8.0.0 — Production generation repair

## Scope
Production request handlers, creator UI, worker renderer and worker gateway capabilities were updated. No fake media is returned as a successful generation. Test files remain development-only; the live paths use the actual renderer, Gemini endpoints and MongoDB. Existing pricing, trial duration, eligibility and payment/security checks are retained. Existing activated trials keep their original expiry. This archive does not deploy the live website or validate its private credentials.

## Changes
- Image trial activation accepts either the real Gemini image capability or the local image-rendering capability. Uploaded photos use the local composition capability, not the narrated-video or Gemini gate.
- The image form has an explicit local 3D robot artwork choice. It generates a new branded PNG using the procedural renderer and FFmpeg, not a stock image or a Gemini response. Local robotic artwork is limited to supported scenes. Gemini text-to-image remains a separate provider-backed choice, and no simulated AI result is substituted if it fails.
- Music/photo-and-audio video readiness no longer depends on speech synthesis. Narrated and robotic video still require the speech and video tools. Font availability is checked before advertising rendering readiness. Linux workers ignore Windows drive-letter font paths and use the installed default fonts.
- Free-trial activation opens the create form, and active trial generation is labeled as free. The dashboard refreshes readiness while visible and shows provider failures. Production calls retain the existing atomic access checks and job queue; completed media is generated and stored by the production worker, not the UI.
- Worker daemon propagates the new capabilities to the authenticated gateway. Deploy all three services together; old worker deployments cannot report the new local image capability.
- The packaged .env files are unchanged from 7.9.0. Private configuration remains outside Git and should be replaced with rotated credentials through authorized production settings. No keys are embedded in frontend code.

## Hosted verification (not performed here)
1. Use the existing approved deployment workflow for frontend, backend and worker. The worker project must start its production Docker daemon, not only a serverless gateway. Vercel Daemons run continuously in production and may incur usage charges. Do not enable unattended publishing as a side effect of enabling personal generation.
2. Confirm backend and worker use matching MongoDB database, authenticated worker connection and payment mode, and that PERSONAL_GENERATE=true on the actual worker. The existing production flags for automatic generation/publishing remain unchanged. Check the deployed worker logs and daemon status. Do not expose credentials in screenshots or logs.
3. On an authorized computer with rotated credentials already configured, run `node scripts/check-live-generation.js` from the root. This uses the actual configured worker health endpoint; no generation, charge, or publishing request is sent. Provider model lookup only verifies reported model accessibility, not actual generation quotas or billing.
4. Sign in with an eligible creator account, activate an unused product's three-day trial, select local robotic artwork and request a PNG. Then create a narrated robotic video with a short script and verify completion, preview, download and zero platform charge. For a Gemini image or script, select the provider-backed option and verify actual returned content and provider quota. A free platform trial does not remove provider costs or quotas.
5. If a job is stuck queued, check the continuous daemon, database and PERSONAL_GENERATE. If the job fails, inspect its displayed error and worker logs; failed output must not be labeled complete. If the trial has already expired, this release does not restart it.

## Actual local verification
- Backend suite 100/100, standalone worker suite 36/36, frontend build passed.
- Invoked the real worker `generateImage` and `renderService` functions with no Gemini key, using Windows font paths on Linux. Produced a 960x540 PNG and 15.033-second H.264/AAC 1280x720 MP4. These are local outputs, not evidence of a successful hosted creator session.
- No live Google, Gemini, MongoDB, payment or social publishing transactions were performed. This release does not provide unrestricted photorealistic animation or guaranteed unlimited free cloud compute.
