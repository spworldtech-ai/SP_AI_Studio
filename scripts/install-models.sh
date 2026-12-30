#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
venv="$HOME/sp-ai-video-venv"
[[ -x "$venv/bin/python" ]] || python3 -m venv "$venv"
for arg in "$@"; do if [[ "$arg" == --download ]]; then "$venv/bin/python" -m pip install -r scripts/local-video-requirements.txt; break; fi; done
"$venv/bin/python" scripts/install-local-models.py "$@"
printf 'LOCAL_VIDEO_PYTHON=%s/bin/python\n' "$venv"
