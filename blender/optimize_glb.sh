#!/usr/bin/env bash
# optimize_glb.sh — Compress raw JXIA GLB with Meshopt geometry & KTX2 textures (target: 3–6 MB)
#
# Requirements (local workstation):
#   npm install -g @gltf-transform/cli
#   toktx (from Khronos KTX-Software) for KTX2 texture compression
#
# Usage:
#   ./optimize_glb.sh ./output/jxia_raw.glb ../web/public/models/jxia.glb

set -euo pipefail

INPUT="${1:-./output/jxia_raw.glb}"
OUTPUT="${2:-../web/public/models/jxia.glb}"

if [[ ! -f "$INPUT" ]]; then
  echo "Error: Input GLB not found: $INPUT" >&2
  echo "Run Blender export first: blender --background ./output/jxia.blend --python export_glb.py -- --out $INPUT" >&2
  exit 1
fi

if ! command -v gltf-transform >/dev/null 2>&1; then
  echo "Error: gltf-transform CLI not found. Install via: npm install -g @gltf-transform/cli" >&2
  exit 1
fi

mkdir -p "$(dirname "$OUTPUT")"

echo "[optimize_glb] Inspecting input..."
gltf-transform inspect "$INPUT"

echo "[optimize_glb] Applying dedup, prune, resample, meshopt, and optional KTX2..."
if command -v toktx >/dev/null 2>&1; then
  gltf-transform optimize "$INPUT" "$OUTPUT" \
    --compress meshopt \
    --texture-compress ktx2 \
    --texture-size 1024
else
  echo "[optimize_glb] Warning: toktx not found; applying Meshopt + WebP fallback."
  gltf-transform optimize "$INPUT" "$OUTPUT" \
    --compress meshopt \
    --texture-compress webp \
    --texture-size 1024
fi

echo "[optimize_glb] Done! Output size:"
ls -lh "$OUTPUT"
gltf-transform inspect "$OUTPUT"
