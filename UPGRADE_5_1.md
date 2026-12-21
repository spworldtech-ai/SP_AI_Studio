# SP WorldTech AI Studio — Consolidated project upgrade

## Project layout

`frontend/` is the only public web application and `backend/` is the only backend. The worker is inside `backend/worker/`. The old root API, worker, frontend files, duplicate shared modules, stale root tests and empty nested backend lockfile have been retired. Root `npm test` delegates to the current backend suite and root `npm run build` remains a local frontend preview. The previous ZIP remains your backup.

Extract this release to a fresh directory (or remove the obsolete root copies before replacing files); extracting over an existing folder alone will not delete old files. The original Git history is included. Use `git add -A` to stage removals and additions and `node scripts/check-git-secrets.js` before committing. Keep this archive private: it retains the existing local `.env` values, which must never be committed.

## Configuration switches

The supplied `.env` values and blank-secret template remain safe by default: generation, publishing and both scheduling switches are false; YouTube defaults to private. No external requests were made to publish or generate live media. Configure hosted variables separately on the Vercel backend and the persistent worker. Eligible authorized operators must review all platform permissions, account requirements and costs before turning on production automation. Keep a single scheduler and single worker. The existing Cron is at 08:00 UTC; `DAILY_UTC_HOUR` only controls the independent worker scheduler. `MIGRATE_LEGACY_JOBS=false` prevents migration. `YOUTUBE_MADE_FOR_KIDS` is a fallback only: the review UI requires the actual audience for a YouTube submission. Private/public/unlisted are supported and explicit review selections override the default. Setting false does not enable the corresponding feature. Publishing still requires review; TikTok sends a draft, not a public post.

## Video features and limitations

Daily planning targets 50 (configurable from 1–50): 25 technology, and 12/13 each of gospel preaching and Bible stories, alternating daily. Jobs are vertical 1080p 30-second clips. The admin custom renderer supports 15–7200 seconds, 720p/1080p, vertical/landscape/square. Long durations are experimental and not validated end-to-end. The creator dashboard retains its existing 15–600 second and 2 MB source-media limits, and supports the same orientation and resolution options. The renderer produces narrated illustrations/text and user-supplied imagery; it is not a full cinematic generative animation model. Audio-based music videos can end when supplied audio ends. There is no automatic long-video clipping feature. All daily clips require actual review and checking for originality, rights, truthful claims and AI disclosure. Promotion copy is a local unpaid draft stored with generated jobs, not a paid campaign or monetization activation. No paid advertising purchases are implemented.

Current adapter compatibility is deliberately narrower than provider-wide limits: 15–90 second vertical videos can be submitted to Facebook and Instagram Reels and TikTok drafts. YouTube accepts compatible short/regular video files; longer or other-format files can be downloaded for manual upload when unsupported. In-memory uploader limit: 30 MB for Meta/TikTok, 128 MB for YouTube. TikTok retains five-draft rolling local cap, plus provider limits and creator completion. No promise of 50 live posts/day or eligibility for monetization. The project uses a shared administrator-managed account configuration, not per-user social publishing. Paystack remains sandbox-only. No live platform verification, provider audit, account eligibility check, database connection or actual upload was performed.

## Facebook verification and deletion

The exact static tag is included in `frontend/index.html` and copied into `frontend/dist/index.html`. The build fails if the exact tag is missing from the HTML head. After deploying, view the actual source at https://aistudio.spworldtech.com/ and request verification in Meta Business Settings. Only Meta can mark the domain verified. Public data deletion remains available at https://aistudio.spworldtech.com/data-deletion; authenticated deletion requests are stored for manual verified administrator processing, not automatically erased.

## Local verification and deployment

Use Node 22. Install backend dependencies (`npm --prefix backend ci`). `npm test` exercises the canonical backend; FFmpeg, FFprobe, eSpeak and fonts are needed for real render tests. Build frontend with `npm --prefix frontend run build`. Deploy Vercel projects separately with root directories `frontend` and `backend`; do not deploy repository root. Worker needs persistent writable media storage, a separately hosted long-running process and MongoDB. Do not use Vercel Functions as the persistent FFmpeg worker. Existing OAuth callback remains https://aistudio.spworldtech.com/api/oauth/google.
