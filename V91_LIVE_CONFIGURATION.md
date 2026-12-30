# SP WORLDTECH AI STUDIO 9.1.0 — production configuration repair

## Release boundary
This is the complete revised source, not a live deployment. No hosted environment was changed. No live account, payment, database, or generative video request succeeded during this revision. The attempted actual video validation stopped before inference: the Wan model path is missing or not installed. The authenticated hosted health check stopped because the released archive has no private worker token. Do not advertise the video features as verified until the real creator flow succeeds.

## Production activation
- Personal generation, scheduled generation, daily worker schedule, automatic generation, and individually approved publication are now true in backend/worker environment templates. Cloud storage uses MongoDB and production payment mode is live. The worker owns daily scheduling; the redundant authenticated backend cron returns a worker-owned scheduling message instead of enqueuing twice.
- Wan is the default provider selection, not a bundled video model. The CUDA host must have appropriate installed T2V and I2V weights for all video products. The existing Python inference adapter requires real GPU/Python dependencies. The CPU Vercel daemon is not a suitable GPU host. Existing optional Omni provider selection is respected; paid generation is never automatically authorized. Keep the Vercel gateway and a single persistent GPU daemon, not competing workers. See V90_PRODUCTION_VIDEO_README.md for model/provider installation and topology; its old flag defaults are superseded by this release.
- Maximum configured job duration is 600 seconds; this is a limit, not a promise of capacity. Daily target remains 50 with existing scheduling and approval constraints. Publishing still requires explicit review, authorized accounts, and compatible platform settings. No ads are purchased. Private YouTube visibility, safety gates, paid inference permission, and migration options must not be blindly switched on.
- No production fallback to procedural animation, sample clips or prerecorded results. Music/drama use actual provider footage when the provider is available. Native sound and exact character branding/lip synchronization are model-dependent.

## Local configuration (Windows PowerShell)
Back up the actual private environment files before extracting, preserve `.git`, and merge only the configuration variable changes. Rotate any exposed secrets before reusing them. The supplied .env files have placeholders, not working credentials. Do not copy actual keys into .env.sample.

```powershell
cd C:\Users\USER\SP_AI_Studio
node scripts/configure-live.js
node scripts/configure-live.js --apply
npm.cmd run check:production
```
The configuration command explicitly sets local production flags, removes duplicate managed settings, and uses a valid existing matching live public payment key from backend or frontend. It preserves unrelated settings and secret values in place; it does not print those values or change Vercel. If only test/malformed public keys are available, it stops without writing files. Do not override platform age, billing, or account requirements. The local production build command is `npm.cmd --prefix frontend run build:live`; it deliberately uses the private frontend .env rather than conflicting terminal payment flags, and rejects missing/invalid live public keys. Hosted builds still use hosted configuration. The normal frontend build can compile without keys but that alone is not proof of payments.

Configure the actual GPU host with installed models (`WAN_T2V_MODEL_DIR`, `WAN_I2V_MODEL_DIR`) and private provider/database/worker credentials. Keep matching backend and worker private credentials. Run the actual provider validation on that host:

```powershell
cd C:\Users\USER\SP_AI_Studio\worker
node scripts/verify-cinematic.js --generate
```
Only if a real video is returned does this command save `verified-robot-output.mp4`. Inspect it visually. If using a paid provider, explicit authorized billing consent is required before generation. For production use one persistent daemon (`npm start` in worker), with the gateway configured for the same MongoDB database; do not launch a second worker against production.

## Hosted deployment and live acceptance
No automatic Git push/deployment was performed. Apply the same actual settings to the authorized production projects separately. Vercel env values must be plain `live` / `true`, not full assignments. The backend and worker must agree on live mode and private credentials. The GPU worker host must actually have the model dependencies; flags cannot provide them. Run the root `node scripts/check-live-generation.js` after deploying. The check reports worker status, automation flags, and actual provider metadata/GPU readiness, not an actual generated video. Then sign in to the real creator website with an authorized account and activate a fresh eligible trial. Generate and download an original AI image, a short original moving robotic video, a music video with authorized reference images/audio, and a drama video with separate authorized reference images and descriptions. Inspect all generated results and verify no trial platform charge. Do not publish anything automatically until a generated result has been reviewed and approved. A free platform trial does not make compute free.
