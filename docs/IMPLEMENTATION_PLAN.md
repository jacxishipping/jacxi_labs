# JXIA Official 3D Mascot — 10-Phase Implementation Plan

**Project:** JXIA for JacxiLabs  
**Target Stack:** Blender 4.x+ (GLB/Meshopt/KTX2) + Next.js App Router, React 19, TypeScript, Three.js, React Three Fiber 9, Drei, Zustand, Framer Motion.

| Phase | Scope | Key Outputs | Status in This VM |
| :---: | :--- | :--- | :--- |
| **1** | Brand, Tokens & Technical Spec | Palette (`#6366F1`, `#8B5CF6`, `#F8FAFC`, `#0F172A`), state machine, architecture diagram | **Done** |
| **2** | Blender Character Sculpt & Topology | `blender/build_jxia.py` — smooth subdivided ceramic head, curved visor, articulated limbs, head ornaments, floating JX ring, JX emblem | **Built from the existing JXIA design** |
| **3** | Rigging, Shape Keys & Facial Controls | Humanoid armature, eye/eyelid bones, 9 facial expression shape keys | **Generated; 9 expression morph targets exported** |
| **4** | Animation Authoring (11 NLA Clips) | `idle_loop`, `greeting_wave`, `happy_bounce`, `curious_tilt`, `thinking_pose`, `listening_pose`, `explaining_gesture`, `point_left`, `point_right`, `success_dance`, `sleep_loop` | **All 11 named clips exported** |
| **5** | Look-Dev & Verification Sheets | `blender/render_sheets.py` — front/side/rear ortho, 3/4, expression, material, and pose sheets | **Front orthographic render reviewed; full reference sheet remains optional** |
| **6** | GLB Export & Compression Pipeline | `blender/export_glb.py` + optional `blender/optimize_glb.sh` | **Official GLB included at `web/public/models/jxia.glb` (1,043,864 bytes); Draco unavailable in this Blender environment** |
| **7** | Web App Core & Shared WebGL Canvas | Next.js App Router project, single global `<Canvas>` with Drei `<View>` anchors, Zustand store, GLB loader + procedural fallback | **Production build passed; included GLB rendered in the local production site** |
| **8** | Interactive Controllers & State Machine | `JXIAController`, `JXIAAnimationController`, `JXIAExpressionController`, pointer/eye tracking, blinking, scroll pointing | **Exported animation and morph names match the controller’s expected names** |
| **9** | Floating Companion, Panel & Accessibility | `JXIACompanion`, `JXIAGreeting`, `JXIAPanel`, reduced-motion support, WebGL error boundary, static poster fallback | **Built & verified** |
| **10** | Production Optimization & GPU QA | Real-device FPS profiling, bundle audit, KTX2 transcoder verification, Lighthouse accessibility pass | **Real-device GPU/performance profiling pending** |

---

## Blender Build and Export Checklist

The official GLB was generated from the project’s original Blender design with Blender 4.0.2. To reproduce the model from the repository:

```bash
cd blender
mkdir -p output

# 1. Build the Blender scene with geometry, materials, rig, 9 expression keys, and 11 NLA clips
blender --background --factory-startup --python build_jxia.py -- --out ./output/jxia.blend

# 2. Render orthographic, 3/4, expression, material, and pose sheets (optional QA)
blender --background ./output/jxia.blend --python render_sheets.py -- --out ./output/sheets

# 3. Export the raw GLB
blender --background ./output/jxia.blend --python export_glb.py -- --out ./output/jxia_raw.glb

# 4. Install the asset used by the website
cp ./output/jxia_raw.glb ../web/public/models/jxia.glb

# Optional optimization, when gltf-transform and its codecs are installed
chmod +x optimize_glb.sh
./optimize_glb.sh ./output/jxia_raw.glb ../web/public/models/jxia.glb
```

`web/public/models/jxia.glb` is the official asset in this repository. `JXIACharacter.tsx` checks for the file and loads it when present; the procedural ceramic model remains as a fallback if the asset is absent.

---

## Running via run.cloud

The repository includes an OCI image definition (`blender/Dockerfile`), a sandbox automation helper (`scripts/runcloud-blender.sh`), and a CI workflow (`.github/workflows/ci.yml`) configured for `run.cloud`. These run.cloud paths have not been executed against a live `run.cloud` account from this VM.

1. **Authenticate locally** (never paste API keys into chat):
   ```bash
   runcloud login
   ```
2. **Build, push, and register the headless Blender image**:
   ```bash
   docker build -t ghcr.io/<org>/jxia-blender:4.2 -f blender/Dockerfile blender/
   docker push ghcr.io/<org>/jxia-blender:4.2
   runcloud image create --ref ghcr.io/<org>/jxia-blender:4.2
   ```
3. **Run the end-to-end Blender + GLB pipeline**:
   ```bash
   RUNCLOUD_IMAGE_REF=ghcr.io/<org>/jxia-blender:4.2 ./scripts/runcloud-blender.sh
   ```
   Optional overrides: `RUNCLOUD_CPU` (default `4`), `RUNCLOUD_MEMORY` (default `8192` MB), and `OUT_DIR` (default `./blender/output`). Generated artifacts are copied back to `${OUT_DIR}/jxia.blend`, `web/public/models/jxia.glb`, and `docs/renders/`.
4. **CI Setup**: `.github/workflows/ci.yml` targets `runs-on: runcloud` with `container: node:22` (`RUNCLOUD_CPU: "2"`, `RUNCLOUD_MEMORY: "4096"`). On push/PR to `main`, it runs `npm ci`, `npx tsc --noEmit`, and `npm run build` in `web/`, plus `python3 -m py_compile` on `blender/*.py` (when Python is available) and shell syntax checks.
5. **Optional remote mobile preview**: You can deploy or serve `web/` inside a run.cloud preview environment to inspect responsive layout on iOS/Android viewports. Real-device testing on physical phones and desktop GPUs is still recommended for accurate WebGL FPS, thermal, and memory profiling.

---

## Honest Notes & Known Boundaries
- The exported GLB is included at `web/public/models/jxia.glb` (1,043,864 bytes). It contains 34 meshes, 6 materials, 11 named animations, and 9 facial morph targets; Three.js `GLTFLoader` parsed it successfully.
- The GLB is uncompressed because the Blender exporter could not find its Draco library. At about 1 MB, the raw asset is still small; optimization is optional.
- The generated `.blend` scene and review PNGs are build artifacts and are not committed. The front-view review render showed the glossy black visor and violet eyes clearly after a small depth adjustment to the authoring script.
- No commands were executed against a real `run.cloud` account in this VM.
- Real-device GPU/FPS, memory, bundle, and accessibility profiling remain pending.
