> Historical guide — for current automation settings and GPU deployment, follow [AUTOMATION_ENABLED.md](AUTOMATION_ENABLED.md) and [GPU_PRODUCTION_SETUP.md](GPU_PRODUCTION_SETUP.md). Earlier disabled settings are not current production defaults.

# Account trial and real video integration update

- Administrator: verified administrator session bypasses platform generation charges and plan allowances. Hardware, safety, service availability and external provider limits still apply.
- Creators: one opt-in 72-hour trial across generation products, starting at activation. Existing product trials use the earliest recorded activation. After expiry, existing wallet and subscription rules apply. Social connection purchases remain a separate feature. No automatic billing.
- Local video: four model adapters and installers, fresh random seeds, static footage rejection, sampled decoded-frame fingerprint checks within scenes and across completed job outputs (MongoDB). File-storage daily mode checks existing jobs. This is exact sampled-fingerprint detection, not a guarantee of semantic uniqueness or visual quality. No fake video fallback in the cinematic generation path.
- Model weights and CUDA dependencies are NOT bundled. Real inference, model repository compatibility, licenses, live payments and publishing have NOT been verified. Only use official weights whose licenses permit your intended usage.

## Installation
1. Install Node 22, Python, FFmpeg, compatible NVIDIA driver, and CUDA-enabled PyTorch in the model virtual environment. Use official PyTorch installation selector https://pytorch.org/get-started/locally/ .
2. Run `scripts/install-models.sh --models wan21 wan22 ltx cogvideox --mode both` (preview), or on Windows run `powershell -File scripts/install-models.ps1 -Models wan21,wan22,ltx,cogvideox -Mode both` from PowerShell. Review model licenses and disk capacity; add `--download --accept-licenses` on Linux or `-Download -AcceptLicenses` on Windows only when ready. Install CUDA-enabled PyTorch into `$HOME/sp-ai-video-venv` before downloading.
3. Set worker private `.env` based on `.env.sample`: `VIDEO_AI_PROVIDER=local`, `LOCAL_VIDEO_PYTHON` to the virtualenv Python, `LOCAL_MODEL_ROOT` to the external model directory, `LOCAL_MODEL_ORDER=wan22,wan21,ltx,cogvideox`, `VIDEO_AI_ALLOW_PAID=false`. Restore private settings from your secure copy; never commit secrets. Configure MongoDB and worker authentication. Enable `PERSONAL_GENERATE=true` only when ready. Keep automation/publishing disabled until live checks succeed.
4. Run worker health checks and a real prompt-to-video job. Verify movement, output duration, provenance and uniqueness before enabling production automation. Vercel remains for frontend/backend, not GPU inference.
5. Deployment is manual; no live deployment has been performed. The original project version identifiers are preserved.

## Verification
See `V92_FOCUSED_TEST_RESULTS.txt`. Focused tests and frontend build only; full suite and live GPU inference not verified. Existing older release reports are historical, not evidence of this update.
