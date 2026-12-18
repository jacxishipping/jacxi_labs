#!/usr/bin/env bash
# runcloud-blender.sh — End-to-end headless JXIA Blender pipeline via run.cloud
#
# Usage:
#   RUNCLOUD_IMAGE_REF=ghcr.io/<org>/jxia-blender:4.2 ./scripts/runcloud-blender.sh
#
# Optional environment variables:
#   RUNCLOUD_IMAGE_REF  OCI image reference registered in run.cloud (required)
#   RUNCLOUD_CPU        vCPU allocation for the sandbox (default: 4)
#   RUNCLOUD_MEMORY     Memory in MB for the sandbox (default: 8192)
#   OUT_DIR             Local directory for copied-back artifacts (default: ./blender/output)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

RUNCLOUD_IMAGE_REF="${RUNCLOUD_IMAGE_REF:-}"
RUNCLOUD_CPU="${RUNCLOUD_CPU:-4}"
RUNCLOUD_MEMORY="${RUNCLOUD_MEMORY:-8192}"
OUT_DIR="${OUT_DIR:-${REPO_ROOT}/blender/output}"

RENDERS_DEST="${REPO_ROOT}/docs/renders"
GLB_DEST="${REPO_ROOT}/web/public/models/jxia.glb"

if ! command -v runcloud >/dev/null 2>&1; then
  cat >&2 <<'EOF'
Error: `runcloud` CLI not found in PATH.

Install the run.cloud CLI and authenticate locally before running this script:
  runcloud login

Then re-run with your registered Blender OCI image reference:
  RUNCLOUD_IMAGE_REF=ghcr.io/<org>/jxia-blender:4.2 ./scripts/runcloud-blender.sh
EOF
  exit 1
fi

if [[ -z "$RUNCLOUD_IMAGE_REF" ]]; then
  cat >&2 <<'EOF'
Error: RUNCLOUD_IMAGE_REF is not set.

First build/push blender/Dockerfile and register it on run.cloud:
  docker build -t ghcr.io/<org>/jxia-blender:4.2 -f blender/Dockerfile blender/
  docker push ghcr.io/<org>/jxia-blender:4.2
  runcloud image create --ref ghcr.io/<org>/jxia-blender:4.2

Then run:
  RUNCLOUD_IMAGE_REF=ghcr.io/<org>/jxia-blender:4.2 ./scripts/runcloud-blender.sh
EOF
  exit 1
fi

# Verify authentication status before creating a sandbox
if ! runcloud whoami >/dev/null 2>&1; then
  cat >&2 <<'EOF'
Error: Not authenticated with run.cloud (or session expired).
Run `runcloud login` locally in your terminal and try again.
EOF
  exit 1
fi

SANDBOX_ID=""
cleanup() {
  if [[ -n "$SANDBOX_ID" ]]; then
    echo "[runcloud-blender] Stopping sandbox ${SANDBOX_ID}..."
    runcloud sandbox stop "$SANDBOX_ID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

echo "[runcloud-blender] Creating sandbox (image=${RUNCLOUD_IMAGE_REF}, cpu=${RUNCLOUD_CPU}, mem=${RUNCLOUD_MEMORY}MB)..."
SANDBOX_ID="$(
  runcloud sandbox create \
    --image "$RUNCLOUD_IMAGE_REF" \
    --cpu "$RUNCLOUD_CPU" \
    --memory "$RUNCLOUD_MEMORY" \
    --quiet
)"

if [[ -z "$SANDBOX_ID" ]]; then
  echo "Error: Failed to retrieve sandbox ID from runcloud sandbox create." >&2
  exit 1
fi
echo "[runcloud-blender] Sandbox ready: ${SANDBOX_ID}"

echo "[runcloud-blender] Copying blender/ pipeline scripts into sandbox..."
runcloud sandbox cp "${REPO_ROOT}/blender/." "${SANDBOX_ID}:/workspace/blender/"

echo "[runcloud-blender] Executing headless Blender build, render sheets, GLB export, and optimization..."
runcloud sandbox exec "$SANDBOX_ID" -- bash -euo pipefail -c '
  cd /workspace/blender
  chmod +x optimize_glb.sh
  mkdir -p /workspace/out/sheets /workspace/out/models
  blender --background --python build_jxia.py -- --out /workspace/out/jxia.blend
  blender --background /workspace/out/jxia.blend --python render_sheets.py -- --out /workspace/out/sheets
  blender --background /workspace/out/jxia.blend --python export_glb.py -- --out /workspace/out/jxia_raw.glb
  ./optimize_glb.sh /workspace/out/jxia_raw.glb /workspace/out/models/jxia.glb
'

mkdir -p "$OUT_DIR" "$RENDERS_DEST" "$(dirname "$GLB_DEST")"

echo "[runcloud-blender] Copying generated artifacts back to local workspace..."
runcloud sandbox cp "${SANDBOX_ID}:/workspace/out/jxia.blend" "${OUT_DIR}/jxia.blend"
runcloud sandbox cp "${SANDBOX_ID}:/workspace/out/models/jxia.glb" "${GLB_DEST}"
runcloud sandbox cp "${SANDBOX_ID}:/workspace/out/sheets/." "${RENDERS_DEST}/"

echo "[runcloud-blender] Complete!"
echo "  .blend : ${OUT_DIR}/jxia.blend"
echo "  .glb   : ${GLB_DEST}"
echo "  renders: ${RENDERS_DEST}/"
