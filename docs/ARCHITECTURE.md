# JXIA Official 3D Mascot — Architecture

**Project:** JXIA for JacxiLabs  
**Repository:** `/working_dir/jxia-jacxilabs`  
**Status Date:** 2026-12-17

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

This project uses a **single global WebGL `<Canvas>`** managed by `JXIAController.tsx`:

```text
+-------------------------------------------------------------------+
|  Next.js App Router Page (app/page.tsx)                           |
|                                                                   |
|  +---------------------------+  +------------------------------+  |
|  | Hero Section              |  | Scrollable Feature Sections  |  |
|  |  - JXIAHero.tsx           |  |  - data-jxia-state triggers  |  |
|  |  - heroRef (DOM anchor)   |  |  - point_left / point_right  |  |
|  +-------------+-------------+  +--------------+---------------+  |
|                |                               |                  |
|                v                               v                  |
|        +-------+-------------------------------+-------+          |
|        |   Zustand Store (src/store/jxiaStore.ts)      |          |
|        |   - state, expression, pointer, scrollMode    |          |
|        |   - companionOpen, dismissed, reducedMotion   |          |
|        +-----------------------+-----------------------+          |
|                                |                                  |
|  +-----------------------------v-------------------------------+  |
|  | JXIAController.tsx (Single Global <Canvas> + WebGL Error    |  |
|  | Boundary, fixed inset-0 pointer-events-none z-30)           |  |
|  |                                                             |  |
|  |  - Drei <View track={heroRef}>       (Hero 40–50% viewport) |  |
|  |  - Drei <View track={companionRef}>  (Floating ~80px badge) |  |
|  |  - Shared scene asset loader (useGLTF or Procedural Ceramic |  |
|  |    JXIA fallback — single geometry/material cache)          |  |
|  |  - JXIAAnimationController.tsx (clip crossfading)           |  |
|  |  - JXIAExpressionController.tsx (morph/shape key blending)  |  |
|  +-------------------------------------------------------------+  |
|                                                                   |
|  +-------------------------------------------------------------+  |
|  | JXIACompanion.tsx (Fixed bottom-right DOM anchor + controls)|  |
|  |  - JXIAGreeting.tsx (contextual bubble)                     |  |
|  |  - JXIAPanel.tsx (expandable drawer, no AI backend needed)  |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+
```

Why this architecture works:
- **Zero duplicate WebGL contexts**: Exactly one `<Canvas>` lives for the entire session.
- **Drei `<View>` scissoring**: `heroRef` and `companionRef` act as lightweight DOM tracking boxes. When scrolled past the hero, the Hero `<View>` gracefully exits the viewport while the Companion `<View>` scales smoothly into the bottom-right ~80px dock.
- **Shared state & uninterrupted audio/animation clock**: Both views reflect the exact same Zustand store.
- **Progressive fallback**: If `/public/models/jxia.glb` is absent (as it is prior to local Blender execution), `JXIACharacter.tsx` seamlessly renders the **Procedural Ceramic JXIA** built directly in Three.js with matching proportions, curved head ornaments, glossy faceplate, independent violet eyes with eyelids, floating JX energy ring, and articulated limbs.

---

## 3. State Machine & Transition Table

Nine canonical states in `src/store/jxiaStore.ts`:

| State | Default Clip | Default Expression | Expression Priority | Entry Triggers | Exit / Auto-Transition |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `IDLE` | `idle_loop` | `Neutral` | 1 | Default boot, after transient gestures finish | Remains until triggered |
| `GREETING` | `greeting_wave` | `Happy` | 5 | Initial mount (once), clicking companion greeting | Auto-returns to `IDLE` after 2.6s |
| `CURIOUS` | `curious_tilt` | `Curious` | 3 | Hero hover, hovering interactive cards | Returns to `IDLE` on mouse leave |
| `THINKING` | `thinking_pose` | `Thinking` | 4 | Clicking "Think" in panel or Research section | Manual or next trigger |
| `LISTENING` | `listening_pose` | `Listening` | 4 | Clicking "Listen" in panel or Support section | Manual or next trigger |
| `EXPLAINING` | `explaining_gesture` | `Curious` | 3 | Scrolling into Architecture / Capabilities sections | Follows scroll section |
| `POINTING` | `point_left` / `point_right` | `Curious` | 3 | Scroll intersections with `data-jxia-point="left\|right"` | Follows scroll section |
| `HAPPY` | `happy_bounce` | `Happy` | 5 | Click reaction, "Celebrate" action in panel | Auto-returns to `IDLE` after 2.2s |
| `SLEEPING` | `sleep_loop` | `Sleepy` | 2 | Idle timeout (60s) or manual "Rest" toggle | Wakes on pointer move / click |

### Controlled Interruption Rules
1. Higher or equal `expressionPriority` interrupts immediately with smooth crossfade (`0.28s–0.35s`).
2. `GREETING` and `HAPPY` are protected against passive scroll triggers for the first `1.0s` of their duration so waves and bounces do not stutter.
3. `SLEEPING` yields immediately to any explicit user interaction (`click`, `hover`, panel action).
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
| `public/models/jxia.glb` | **Not generated (absent)** | No Blender binary in VM; web app uses honest procedural ceramic JXIA fallback until GLB is exported locally |
| `web/` Next.js + R3F app | **Built & type-checked** | Verified via `npx tsc --noEmit` and `npm run build` |
| GPU FPS / WebGL visual QA | **Unmeasured (requires browser GPU)** | No headless GPU browser benchmark run in this VM; no fabricated FPS numbers |
