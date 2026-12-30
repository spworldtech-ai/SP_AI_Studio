# SP WORLDTECH AI STUDIO 9.0.0 — genuine video provider integration

## Release status
Source upgrade, **not a deployed or live-verified release**. No real provider API request, live database operation, payment, or social media publication was performed during development. Do not advertise or accept payment for a video feature until its actual production acceptance test succeeds. No legacy demo clips are shipped or deployed. The public gallery intentionally shows that verified clips are not available yet. The old procedural utilities remain for historical regression tests only; creator and scheduled video jobs use `renderCinematic`, not those utilities.

## Changes
- Creator, personal, music, drama, photo-reference and scheduled video jobs use a genuine generative video provider. Every generated shot requests all characters to be advanced humanoid robots wearing SP WORLDTECH insignia. A visible SP WORLDTECH / AI GENERATED label is applied to creator exports. The provider's output must be inspected for character design, branding, movement and consistency; prompting does not guarantee exact logo placement or lip synchronization.
- Current Google Gemini Omni 1.2 Flash Interactions API integration, including text and authorized reference images, asynchronous status polling, bounded download, MP4 validation and scene assembly. Each native shot is 3–15 seconds. A longer video is assembled from multiple generated shots. Square exports use padding from a supported model aspect ratio. No slideshow, prerecorded demo or procedural animation fallback.
- Optional local Wan 2.1 Diffusers CUDA inference adapter, using installed T2V model weights and optional I2V weights. It creates real silent 5-second moving footage; the editor trims each clip and adds authorized audio or local narration. It is not trained for lip synchronization. Model files, CUDA infrastructure and Python dependencies are not included. The Python source was syntax-checked only; actual GPU inference was not run.
- Image jobs use Gemini image generation for both text and reference-image input. Voice generation and scripts remain separate products. Audio upload does not train or clone the voice. The supplied track is placed over generated moving video, trimmed or padded with silence to the selected duration. No newly composed music or automatic singing synchronization is claimed.
- A lightweight sampled-frame check rejects static provider output. FFmpeg validates and assembles clips; it does not generate the AI characters. This check does not verify semantic correctness or all branding.
- Three-day product trial stays zero platform charge, with no automatic renewal and existing atomic entitlement checks. A missing model, duration cap or image-to-video capability blocks activation or generation before an entitlement is charged. Missing legacy `suspended` fields are initialized without overriding existing suspensions. Provider errors are reported; existing failure/refund handling remains. Existing expired trials are not silently reset. A metadata check is not proof of available quota or successful generation.
- Existing pricing, database design, Google authentication, Paystack, four social connections and revenue integration are retained; no live verification was performed for them. Automatic generation/publishing remains off in the supplied environment defaults. Old scheduled outputs cannot be approved for publishing by the new worker without generation provenance. Existing creator media remains accessible and old video outputs are labeled legacy.
- Corrected environment templates (including fixed admin allowlist and missing variable names); removed all uploaded secret values from the returned copy. Do not overwrite your private configuration with these placeholders. Rotate exposed access/API tokens and database credentials, and update both backend and worker matching values. For persistent connection encryption keys, follow a planned migration rather than blindly replacing a key used for existing encrypted records. Keep `.env` out of Git and deployment builds.

## Provider choice (operator must explicitly configure)
`VIDEO_AI_PROVIDER=disabled` and `VIDEO_AI_ALLOW_PAID=false` are intentional defaults. There is no automatic paid fallback. Without a real provider, video creation is unavailable; the app does not fake a result. Gemini text or image access alone does not enable videos.

### No per-video API fee — own GPU host
Wan 2.1 is an open model, but GPU hardware, model downloads, storage, electricity and network can cost money. A normal CPU-only Vercel worker cannot run these model weights. An authorized operator can provision a suitable CUDA GPU host and install PyTorch with CUDA support for that system, then install `diffusers`, `transformers`, `accelerate`, `ftfy`, `imageio`, `imageio-ffmpeg`, `Pillow` and the model files. See the official setup/model cards:
- https://huggingface.co/docs/diffusers/en/api/pipelines/wan
- https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B-Diffusers
- https://huggingface.co/Wan-AI/Wan2.1-I2V-14B-480P-Diffusers (optional, requires much greater GPU/host memory)

Set worker configuration privately:
```
VIDEO_AI_PROVIDER=wan
VIDEO_AI_ALLOW_PAID=false
WAN_PYTHON=python3
WAN_T2V_MODEL_DIR=/absolute/path/to/local/t2v-model
WAN_I2V_MODEL_DIR=/absolute/path/to/local/i2v-model
VIDEO_AI_MAX_SECONDS=90
PERSONAL_GENERATE=true
WORKER_CLOUD=true
STORAGE_MODE=mongodb
```
Keep the same database and authorized worker token configured for the API gateway. Use one persistent worker daemon; do not launch competing workers with the same database. If the GPU machine runs `worker/scripts/daemon.js` using the authorized MongoDB lease, disable the Vercel CPU daemon for that same lease while retaining the authenticated worker gateway. This topology requires operator deployment configuration; it is not pre-provisioned by the ZIP. The sample Dockerfile is CPU-only. Start with a short validation project; multi-shot generation can be resource-intensive. Do not run a local Windows worker alongside production against the same database.

### Cloud model (optional, paid)
Google documents the current Omni model at https://ai.google.dev/gemini-api/docs/omni and pricing at https://ai.google.dev/gemini-api/docs/pricing . It has no free video tier. If an authorized operator independently approves provider spend, configure `VIDEO_AI_PROVIDER=omni`, `GEMINI_VIDEO_MODEL=gemini-omni-1.2-flash`, `VIDEO_AI_ALLOW_PAID=true`, and a valid private `GEMINI_API_KEY` with model access. Otherwise leave paid mode false. Use provider billing limits and operator capacity controls; the 90-second per-job default is not a daily spending limit. Increase `VIDEO_AI_MAX_SECONDS` up to 600 only after testing capacity; long product is unavailable when the maximum is under 91 seconds. Neither a free platform trial nor an unlimited-request subscription grants unlimited free provider compute.

## Before deploying manually
1. Back up your existing private `.env` and Git history; extract the updated source without overwriting private credentials. Merge the new variable names and use rotated credentials. `.env.sample` must remain free of secrets. Restore only valid settings on the hosting dashboard.
2. Use Node 22.x. Install dependencies with `npm.cmd --prefix backend ci`, `npm.cmd --prefix worker ci`, and `npm.cmd --prefix frontend ci`. Run `npm.cmd --prefix backend test`, `npm.cmd --prefix worker test`, `npm.cmd --prefix frontend run build`. These are local regression tests and not a guarantee of live operation.
3. In the actual worker environment, check `node scripts/verify-cinematic.js` from the worker folder. This makes only a metadata/local GPU check. For a deliberate 15-second actual generation check, the authorized operator may run `node scripts/verify-cinematic.js --generate` after choosing and provisioning a provider. For paid providers, this can incur costs. The result is a local `verified-robot-output.mp4`; it is not a live customer job. Review it visually. No automatic deployment or GitHub push is performed.
4. Update hosting environment variables, deploy backend, worker and frontend manually in existing projects. Verify the worker daemon is continuously running, the canonical HTTPS domains, MongoDB and matching authentication, and use `node scripts/check-live-generation.js` from the root. The diagnostic reads local backend/worker config or terminal settings; it does not retrieve hosted secrets.
5. Live end-to-end acceptance: with an authorized creator, activate an available trial only once; submit a genuine image and a 15-second video prompt; check queued/rendering/completed states; inspect moving robotic characters and branding, audio, duration and playback/download. Verify no wallet debit on the trial. Test reference images, music, drama and longer clips separately. Confirm failures do not return substitute media. Verify Google login and eligible platform integrations separately. Use provider and deployment logs without disclosing credentials.
6. Only after success, enable publishing according to platform rules and authorized review. Do not enable unrestricted publishing or accept charges for unavailable services. Add only actual model-generated, reviewed clips to the public gallery.

## Verification performed here
- Backend 100/100 offline regression tests (including corrected templates and updated no-demo/provider-readiness requirements).
- Frontend build succeeded, legacy demo MP4 assets removed.
- New focused worker tests 4/4: scene order/branding prompt, disabled-provider behavior, HTTP request/error contract, moving test-fixture MP4 normalization plus rejection of static footage. The request contract uses simulated network responses **only inside tests**; no generated customer sample is provided.
- Full standalone worker suite started, but did not complete within the execution window. Its final pass/fail count is unverified. Python syntax check passed; actual Wan inference not tested. Live services and provider entitlement not tested. Treat this as a deployment candidate, not a 100% live release.
