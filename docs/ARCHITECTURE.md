# JXIA Official 3D Mascot — Architecture

**Project:** JXIA for JacxiLabs  
**Repository:** `jacxishipping/jacxi_labs`

**Status Date:** 2026-12-18

## 1. Visual Identity & Design Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| Indigo | `#6366F1` | Primary brand accent, active UI indicators, JX energy ring gradient stop |
| Violet | `#8B5CF6` | Luminous eyes, subtle aura accents, interactive focus states |
| Background | `#F8FAFC` | Light porcelain surface, generous negative space, crisp editorial canvas |
| Dark | `#0F172A` | Primary typography, glossy black faceplate contrast, dark panel controls |

Character silhouette: JXIA is a minimalist, friendly, non-human ceramic robot mascot with a smooth white ceramic shell, curved glossy black visor faceplate, two luminous violet eyes with independent tracking and eyelids, distinctive curved head ornaments, subtle floating JX energy ring, subtle JX chest emblem, and clean articulated limbs. Anti-slop aesthetic with restrained bloom/glow and physically grounded materials.

---

## 2. Single Shared WebGL Context Strategy

Multiple `<Canvas>` elements on a single page cause duplicate GPU contexts, duplicated shader compilation, duplicated GLB memory, and browser WebGL context-loss errors (especially on mobile Safari/Chrome).

The site uses a **single WebGL `<Canvas>`** for the spatial home, mounted by `SpatialWorld.tsx` inside `SpatialExperience.tsx`:

```text
+-------------------------------------------------------------------+
|  Next.js App Router Page (app/page.tsx)                            |
|                                                                   |
|  SpatialExperience.tsx                                            |
|   - scroll progress -> storyProgress (camera, chapter, route ink)  |
|   - HTML destination index, text-first and quiet-motion modes      |
|   - destination overlay via history.pushState; Escape returns     |
|                                                                   |
|  +-----------------------------+                                  |
|  | SpatialWorld.tsx            |   single <Canvas>                |
|  |  - six room dioramas        |   mounted only when WebGL2       |
|  |  - CameraJourney            |   exists and text view is off    |
|  |  - RouteTrace               |                                  |
|  |  - JXIACharacter            |                                  |
|  |    (GLB or procedural)      |                                  |
|  +-----------------------------+                                  |
|                                                                   |
|  Zustand store (src/store/jxiaStore.ts)                            |
|   - state, clip, expression, pointer, reducedMotion                |
+-------------------------------------------------------------------+
```

Why this architecture works:
- **Zero duplicate WebGL contexts**: Exactly one `<Canvas>` exists on the page, and it is skipped entirely when `webgl2` is unavailable or text view is enabled; the `.scene-fallback` HTML layer remains as the visual base.
- **Shared scene and mascot**: `JXIACharacter` renders inside the same Canvas as the rooms, sharing geometry, materials, and the render loop.
- **Shared state**: The Canvas and the DOM interface reflect the same Zustand store.
- **Progressive fallback**: `JXIACharacter.tsx` loads `public/models/jxia.glb` when present and otherwise renders the **Procedural Ceramic JXIA** built directly in Three.js with matching proportions, curved head ornaments, glossy faceplate, independent violet eyes with eyelids, floating JX energy ring, and articulated limbs.
- **Static destination routes**: `app/[destination]/page.tsx` pre-renders the six destination pages; the same `DestinationInterface` component serves as the in-page overlay on `/` and as a standalone route.
- **Bounded rendering**: The render loop pauses when the Canvas leaves the viewport or the tab is hidden.

---

## 3. State Machine & Transition Table

Nine canonical states in `src/store/jxiaStore.ts`:

| State | Default Clip | Default Expression | Expression Priority | Entry Triggers | Exit / Auto-Transition |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `IDLE` | `idle_loop` | `Neutral` | 1 | Default boot, after transient gestures finish | Remains until triggered |
| `GREETING` | `greeting_wave` | `Happy` | 5 | "Say hello" guide button, clicking the mascot | Auto-returns to `IDLE` after 4.2s |
| `CURIOUS` | `curious_tilt` | `Curious` | 3 | Hovering the mascot | Returns to `IDLE` on pointer leave |
| `THINKING` | `thinking_pose` | `Thinking` | 4 | Clicking "Think" in panel or Research section | Manual or next trigger |
| `LISTENING` | `listening_pose` | `Listening` | 4 | Clicking "Listen" in panel or Support section | Manual or next trigger |
| `EXPLAINING` | `explaining_gesture` | `Curious` | 3 | Scrolling into Architecture / Capabilities sections | Follows scroll section |
| `POINTING` | `point_left` / `point_right` | `Curious` | 3 | Scroll intersections with `data-jxia-point="left\|right"` | Follows scroll section |
| `HAPPY` | `happy_bounce` | `Happy` | 5 | Store API (`transition` calls) | Auto-returns to `IDLE` after 2.2s |
| `SLEEPING` | `sleep_loop` | `Sleepy` | 2 | Store API idle/sleep trigger | Wakes on pointer move / click |

The store keeps all nine states and their transition rules. The current site wires `GREETING`, `CURIOUS`, and `IDLE` through the visible interface (guide button, mascot hover/click); the remaining states are available through the store API without a dedicated UI trigger.

### Controlled Interruption Rules
1. Higher or equal `expressionPriority` interrupts immediately with smooth crossfade (`0.28s–0.35s`).
2. `GREETING` and `HAPPY` are protected against passive scroll triggers for the first `1.0s` of their duration so waves and bounces do not stutter.
3. `SLEEPING` yields immediately to any explicit user interaction (`click`, `hover`, store action).
4. `prefers-reduced-motion: reduce` disables automatic ambient bobbing, rapid transitions, and auto-play wave loops, holding JXIA in a calm static pose with minimal fades.

---

## 4. Animation Blending & Expression Priority Spec

### NLA Clip Blending (`JXIAAnimationController.tsx`)
- Crossfade duration: `0.3s` default (`0.2s` for snappy `POINTING` directional swaps, `0.6s` when entering/exiting `SLEEPING`).
- One-shot clips (`greeting_wave`, `happy_bounce`, `success_dance`): `THREE.LoopOnce`, `clampWhenFinished = true`, followed by scheduled return to `IDLE`.
- Looping clips (`idle_loop`, `thinking_pose`, `listening_pose`, `explaining_gesture`, `point_left`, `point_right`, `sleep_loop`): `THREE.LoopRepeat`.

### Facial Expression Blending (`JXIAExpressionController.tsx`)
- 9 target shape keys matching `blender/build_jxia.py`:
  `Neutral`, `Happy`, `Curious`, `Surprised`, `Thinking`, `Excited`, `Sad`, `Sleepy`, `Listening`.
- Exponential damping: `current += (target - current) * (1 - Math.exp(-8 * dt))` for organic transitions with zero frame-rate dependence.
- **Independent eye tracking**: Eyes track normalized pointer coordinates `[-1, 1]` clamped to ±0.16 rad horizontal / ±0.12 rad vertical.
- **Natural blinking**: Randomized blink interval (`2.8s–5.6s`), `140ms` close-open curve, suppressed when in `SLEEPING` (lids held closed) or `HAPPY` (smile squint).

---

## 5. Honest Verification Status Table

| Component / Deliverable | Status | Notes |
| :--- | :--- | :--- |
| `docs/ARCHITECTURE.md` & `docs/IMPLEMENTATION_PLAN.md` | **Verified** | Written directly to workspace |
| `blender/build_jxia.py` | **Syntax-verified (`py_compile`)** | Blender is **not installed** in this VM; `.blend` generation requires local Blender 4.x+ |
| `blender/render_sheets.py` | **Syntax-verified (`py_compile`)** | Requires local Blender 4.x+ to render PNG sheets |
| `blender/export_glb.py` | **Syntax-verified (`py_compile`)** | Requires local Blender 4.x+ to export `jxia.glb` |
| `blender/optimize_glb.sh` | **Script created** | Requires local `gltf-transform` / `toktx` CLI for Meshopt + KTX2 compression |
| `public/models/jxia.glb` | **Included and parsed** | 1,043,864 bytes; 34 meshes, 6 materials, 11 animation clips, 9 morph targets; procedural ceramic fallback retained when the asset or WebGL is unavailable |
| `web/` Next.js + R3F app | **Built & type-checked** | Verified via `npx tsc --noEmit` and `npm run build` |
| GPU FPS / WebGL visual QA | **Unmeasured (requires browser GPU)** | No headless GPU browser benchmark run in this VM; no fabricated FPS numbers |
