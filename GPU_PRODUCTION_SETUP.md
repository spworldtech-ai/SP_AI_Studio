# SP WorldTech AI Studio — GPU worker deployment

This guide supersedes older Vercel daemon deployment instructions. Frontend and backend remain on Vercel, and the **worker Vercel project is now an HTTP gateway only**. The remote GPU machine runs the existing MongoDB RPC daemon. Both must use the same database and rotated worker token. Never run a second daemon against the same production lease. Existing user, payment, admin and trial code is retained.

## Before deploying

- Have an authorized, eligible account owner provision a Linux NVIDIA GPU host with Docker Engine, Docker Compose v2 and NVIDIA Container Toolkit installed. This package does not supply a GPU, provision a server, or bypass service eligibility/billing rules.
- Check the host with `nvidia-smi`. Plan enough system RAM and persistent storage (start with one model; all seven variants can require hundreds of GB). The Docker image uses Python 3.11 on Debian Bookworm and a CUDA 12.8 PyTorch 2.8.0 wheel; compatible host drivers are required. The build is configurable using Docker build args; the supplied version is a baseline, not a claim that it is the latest.
- Review each model's license and hardware requirements. See the links printed by the model preview command. GPU hours, storage and bandwidth may cost money; free notebooks are not production hosts.
- Rotate the previously exposed credentials. Private `.env` files from your upload remain for your local use; do NOT upload this private ZIP to a public repository. The sample files have no credential values. Update backend/worker/gateway consistently. Coordinate encryption-secret changes with the owner to preserve previously encrypted connections. Set restrictive MongoDB network access. Do not put secrets in frontend or container build args.
- All four automation switches are enabled in the supplied private backend/worker environment files and samples. Keep the actual GPU smoke-test requirement and approval gates enabled. The worker will not generate while its model/tool readiness check fails; it will not submit unapproved or unauthorized content. The persistent worker owns daily scheduling; backend cron does not enqueue a second batch.

## 1. Build on the GPU host (not your HP laptop, Colab or Vercel)

Extract/copy the source securely to the Linux GPU machine. In the project root:

```bash
docker compose -f compose.gpu.yaml build
# Real CUDA computation, package imports, media tools and available storage:
docker compose -f compose.gpu.yaml run --rm gpu-worker /opt/sp-video/bin/python /app/scripts/gpu-preflight.py
```

The build installs Python/venv, CUDA-enabled PyTorch, Diffusers, Transformers, Accelerate, Hugging Face Hub, FFmpeg, FFprobe, eSpeak, fonts and Node dependencies. No model weights are built into the image. The preflight must pass before downloading models.

## 2. Download and test one model first

```bash
docker compose -f compose.gpu.yaml run --rm gpu-worker /opt/sp-video/bin/python /app/scripts/install-local-models.py --models wan21 --mode text
```

Review the printed repository/model license. If accepted by the operator, run:

```bash
docker compose -f compose.gpu.yaml run --rm gpu-worker /opt/sp-video/bin/python /app/scripts/install-local-models.py --models wan21 --mode text --download --accept-licenses
docker compose -f compose.gpu.yaml run --rm gpu-worker /opt/sp-video/bin/python /app/scripts/gpu-smoke.py --model wan21 --mode text --output /data/wan21-test.mp4
```

The download checks CUDA and estimates additional disk bytes from the repository metadata. Weights persist in the `models` volume. The smoke test runs the actual adapter, validates a moving MP4 and records a model/mode-specific local receipt only after success. Copy and visually inspect the generated MP4 from the volume (for example, use a temporary container with a private host bind mount). Receipts are local operational evidence, not a cryptographic proof of origin or a guarantee of future output quality. The source and registry hashes invalidate receipts when the adapter changes; rerun after changing weights, libraries, or GPU.

## 3. Add the remaining models deliberately

Use `--models wan22 ltx cogvideox` with the same installer and `--mode text` (preview first). Then test each with `gpu-smoke.py --model MODEL --mode text --output /data/MODEL-test.mp4`. To enable image-to-video, download with `--mode image` and run `--mode image --image /data/authorized-reference.png` with a suitable reference image that the operator is permitted to use. Stop the service during downloads/smoke tests to avoid GPU resource competition. Larger variants may fail due to VRAM/RAM; do not mark them verified or enable them until a real test passes.

## 4. Deploy the gateway and start the remote daemon

- Use the Vercel web dashboard for the existing worker project with root `worker`. Deploy the revised `worker/vercel.json`, which removes the old CPU daemon. Confirm the previous Vercel daemon is stopped before starting the new GPU worker.
- Keep `WORKER_URL=https://worker.aistudio.spworldtech.com` if that subdomain still points to the existing gateway. Do not point it directly to the GPU machine: the daemon listens on localhost and uses the existing encrypted MongoDB RPC channel. Configure the gateway's MongoDB URI, database and matching worker token privately in Vercel settings. Frontend/backend domains remain unchanged. Set the backend's gateway URL and rotated secrets privately; never expose private credentials to browsers.
- GPU worker `.env` and Compose use `LOCAL_VIDEO_PYTHON=/opt/sp-video/bin/python`, `LOCAL_MODEL_ROOT=/models`, `LOCAL_REQUIRE_SMOKE=true`, `WORKER_CLOUD=true`. Windows paths are not applicable inside the container. Compose overrides paths to the container values.

```bash
docker compose -f compose.gpu.yaml up -d gpu-worker
docker compose -f compose.gpu.yaml logs --tail=100 gpu-worker
```

Verify gateway health through the existing authenticated admin/backend UI. A connected database alone is not a successful generation. Check `generativeVideoReady`, request a short actual video in AI Studio and review different prompts, footage and job history. Verify permissions, limits and AI disclosure before approving a job for publication. The publishing switch is enabled but does not bypass these requirements. Daily target 50 is a setting, not a throughput promise. Each long video requires multiple GPU-generated scenes; benchmark sustained capacity, cost and storage first.

## 5. Existing features and limitations

Admin access and the account-wide 72-hour trial are unchanged. This adds infrastructure configuration, not external API access or real payment verification. The source still uses Gemini for some text/image features; the four local video models do not need paid video inference APIs. Existing voice and music features depend on their separate tools/inputs. Nothing here claims all four models run on one GPU concurrently or that the outputs are guaranteed unique. Failed local inference fails closed. The setup must be tested on the real remote server before release. See GPU_UPGRADE_TEST_RESULTS.txt for the earlier sandbox test evidence and AUTOMATION_UPDATE_TEST_RESULTS.txt for this configuration update.
