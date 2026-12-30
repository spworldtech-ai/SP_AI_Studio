# Automatic generation and approved publishing — current configuration

Both private `.env` files and their credential-free `.env.sample` files in `backend/` and `worker/` now contain:

```env
AUTO_GENERATE=true
AUTO_PUBLISH=true
WORKER_GENERATE=true
WORKER_DAILY_SCHEDULE=true
PERSONAL_GENERATE=true
DAILY_VIDEO_TARGET=50
DAILY_UTC_HOUR=8
VIDEO_GENERATION_MODE=independent
VIDEO_AI_PROVIDER=local
VIDEO_AI_ALLOW_PAID=false
```

The GPU worker additionally retains `LOCAL_REQUIRE_SMOKE=true`, `LOCAL_MODEL_ROOT=/models`, and `LOCAL_VIDEO_PYTHON=/opt/sp-video/bin/python`. Docker Compose reads `worker/.env` without overriding the four automation switches. These are the current configuration defaults, not a claim of live service availability.

## Hosted settings (Vercel web dashboard)

Existing hosted environment variables are not changed by replacing a local ZIP. In your backend Vercel project, open Settings → Environment Variables, edit the four automation variables to `true` for Production, and redeploy through the Deployments page. Preserve other settings and use rotated credentials. The gateway on Vercel is not the GPU daemon. The remote GPU daemon reads its own `worker/.env` via Compose; use the updated private file there. The frontend needs no automation flags. No CLI deployment is required for this instruction.

## Actual behavior

The persistent GPU worker owns daily scheduling (08:00 UTC / 09:00 Nigeria). Backend cron acknowledges that ownership without enqueuing a second batch. A verified local model, working tools, database, configured authorized social account and live worker are still required. The daily target is 50, not a throughput guarantee. Approved jobs can be submitted automatically; existing review/approval, authorization, provider limits, TikTok draft submission, and YouTube visibility settings remain intact. The configuration does not implement autonomous per-user publishing or remove approvals. No paid video API is enabled by this change.

The automatic flags are enabled, not a substitute for actual model readiness. Install the GPU worker and run the real smoke test per GPU_PRODUCTION_SETUP.md. Failed generation remains a failure, not a placeholder video. Do not upload the private ZIP or `.env` to GitHub; rotate previously exposed credentials, coordinating any encryption key changes. This upgrade does not contact providers, run a GPU, post content, process payments, or deploy hosted services. Existing administrator access, account-wide 72-hour trial and payment logic are unchanged.
