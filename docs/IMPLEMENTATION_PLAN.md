# JXIA Official 3D Mascot — 10-Phase Implementation Plan

**Project:** JXIA for JacxiLabs  
**Target Stack:** Blender 4.x+ (GLB/Meshopt/KTX2) + Next.js App Router, React 19, TypeScript, Three.js, React Three Fiber 9, Drei, Zustand, Framer Motion.

| Phase | Scope | Key Outputs | Status in This VM |
| :---: | :--- | :--- | :--- |
| **1** | Brand, Tokens & Technical Spec | Palette (`#6366F1`, `#8B5CF6`, `#F8FAFC`, `#0F172A`), state machine, architecture diagram | **Done** |
| **2** | Blender Character Sculpt & Topology | `blender/build_jxia.py` — smooth subdivided non-primitive ceramic head, curved visor, articulated limbs, curved head ornaments, floating JX ring, JX emblem | **Script ready & syntax-verified** (run locally or via run.cloud in Blender 4.x+) |
| **3** | Rigging, Shape Keys & Facial Controls | Humanoid armature, eye/eyelid bones, 9 facial expression shape keys | **Script ready & syntax-verified** |
| **4** | Animation Authoring (11 NLA Clips) | `idle_loop`, `greeting_wave`, `happy_bounce`, `curious_tilt`, `thinking_pose`, `listening_pose`, `explaining_gesture`, `point_left`, `point_right`, `success_dance`, `sleep_loop` | **Script ready & syntax-verified** |
| **5** | Look-Dev & Verification Sheets | `blender/render_sheets.py` — front/side/rear ortho, 3/4, expression, material, and pose sheets | **Script ready & syntax-verified** (requires local/cloud Blender render) |
| **6** | GLB Export & Compression Pipeline | `blender/export_glb.py` + `blender/optimize_glb.sh` (Meshopt + KTX2, 3–6 MB target) | **Scripts ready** (requires Blender + `gltf-transform`) |
| **7** | Web App Core & Shared WebGL Canvas | Next.js App Router project, single global `<Canvas>` with Drei `<View>` anchors, Zustand store, GLB loader + procedural ceramic fallback | **Built & verified (`tsc` + `next build`)** |
| **8** | Interactive Controllers & State Machine | `JXIAController`, `JXIAAnimationController`, `JXIAExpressionController`, pointer/eye tracking, blinking, scroll pointing | **Built & verified** |
| **9** | Floating Companion, Panel & Accessibility | `JXIACompanion`, `JXIAGreeting`, `JXIAPanel`, reduced-motion support, WebGL error boundary, static poster fallback | **Built & verified** |
| **10** | Production Optimization & GPU QA | Real-device FPS profiling, bundle audit, KTX2 transcoder verification, Lighthouse accessibility pass | **Pending real-device GPU & final GLB** |

---

## Local Blender Execution Checklist

Because `blender` is not installed in the sandbox VM, run these commands on a local workstation with **Blender 4.0+** and **Node.js 20+** to produce the binary assets:

```bash
cd blender

# 1. Build jxia.blend with geometry, materials, rig, 9 shape keys, and 11 NLA clips
blender --background --python build_jxia.py -- --out ./output/jxia.blend

# 2. Render orthographic, 3/4, expression, material, and pose sheets
blender --background ./output/jxia.blend --python render_sheets.py -- --out ./output/sheets

# 3. Export raw GLB
blender --background ./output/jxia.blend --python export_glb.py -- --out ./output/jxia_raw.glb

# 4. Optimize with Meshopt + KTX2 (targets 3–6 MB)
chmod +x optimize_glb.sh
./optimize_glb.sh ./output/jxia_raw.glb ../web/public/models/jxia.glb
```

Once `web/public/models/jxia.glb` is placed in the web project, `JXIACharacter.tsx` automatically loads it instead of the procedural ceramic fallback (controlled via automatic HEAD check so there are no broken 404 crashes).

---

## Running via run.cloud

The repository includes an OCI image definition (`blender/Dockerfile`), a sandbox automation helper (`scripts/runcloud-blender.sh`), and a CI workflow (`.github/workflows/ci.yml`) configured for `run.cloud`. None of these have been executed against a live `run.cloud` account from this VM.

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
- No `.blend`, `.glb`, or rendered PNG sheets are fabricated in this repository.
- No commands were executed against a real `run.cloud` account in this VM.
- No FPS, memory, or GLB byte-size targets are claimed as met prior to Blender export and real-browser GPU profiling.
- All web build checks (`npx tsc --noEmit` and `npm run build`) were executed directly in this VM and reported with their actual output.
