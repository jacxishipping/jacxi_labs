"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { JXIAExpression, useJXIAStore } from "@/store/jxiaStore";

export interface ExpressionRefs {
  eyeL: React.RefObject<THREE.Object3D | null>;
  eyeR: React.RefObject<THREE.Object3D | null>;
  lidL: React.RefObject<THREE.Object3D | null>;
  lidR: React.RefObject<THREE.Object3D | null>;
  gltfRoot?: React.RefObject<THREE.Object3D | null>;
}

interface ExpressionProfile {
  scaleX: number;
  scaleY: number;
  offsetY: number;
  tiltL: number;
  tiltR: number;
  lidY: number;
  emissiveIntensity: number;
}

const EXPRESSION_PROFILES: Record<JXIAExpression, ExpressionProfile> = {
  Neutral:   { scaleX: 1.0,  scaleY: 1.0,  offsetY: 0.0,   tiltL: 0.0,   tiltR: 0.0,   lidY: 0.056, emissiveIntensity: 1.35 },
  Happy:     { scaleX: 1.14, scaleY: 0.54, offsetY: 0.012, tiltL: 0.14,  tiltR: -0.14, lidY: 0.045, emissiveIntensity: 1.65 },
  Curious:   { scaleX: 1.04, scaleY: 1.12, offsetY: 0.008, tiltL: -0.06, tiltR: 0.10,  lidY: 0.060, emissiveIntensity: 1.5 },
  Surprised: { scaleX: 1.18, scaleY: 1.32, offsetY: 0.012, tiltL: 0.0,   tiltR: 0.0,   lidY: 0.070, emissiveIntensity: 1.75 },
  Thinking:  { scaleX: 0.96, scaleY: 0.72, offsetY: 0.018, tiltL: 0.06,  tiltR: 0.06,  lidY: 0.036, emissiveIntensity: 1.25 },
  Excited:   { scaleX: 1.16, scaleY: 1.22, offsetY: 0.014, tiltL: 0.08,  tiltR: -0.08, lidY: 0.066, emissiveIntensity: 1.8 },
  Sad:       { scaleX: 1.0,  scaleY: 0.76, offsetY: -0.01, tiltL: -0.22, tiltR: 0.22,  lidY: 0.032, emissiveIntensity: 1.05 },
  Sleepy:    { scaleX: 1.08, scaleY: 0.16, offsetY: -0.01, tiltL: 0.0,   tiltR: 0.0,   lidY: 0.008, emissiveIntensity: 0.65 },
  Listening: { scaleX: 1.06, scaleY: 1.08, offsetY: 0.006, tiltL: 0.0,   tiltR: 0.0,   lidY: 0.060, emissiveIntensity: 1.55 },
};

/**
 * JXIAExpressionController
 * Drives smooth morph/shape-key blending (for GLB) or procedural eye/eyelid
 * transforms (for fallback), plus independent pointer eye tracking and blinking.
 */
export function JXIAExpressionController({
  refs,
  compact = false,
}: {
  refs: ExpressionRefs;
  compact?: boolean;
}) {
  const blinkTimer = useRef(2.8);
  const blinkPhase = useRef(0);
  const isBlinking = useRef(false);

  const smoothState = useRef<ExpressionProfile>({ ...EXPRESSION_PROFILES.Neutral });
  const smoothLook = useRef({ x: 0, y: 0 });
  const saccade = useRef({ x: 0, y: 0, next: 2.2 });
  const baseNodes = useRef(new WeakMap<THREE.Object3D, { quaternion: THREE.Quaternion; scale: THREE.Vector3 }>());
  const morphCache = useRef<{ root: THREE.Object3D | null; meshes: THREE.Mesh[] }>({ root: null, meshes: [] });
  const scratchEuler = useRef(new THREE.Euler());
  const scratchQuaternion = useRef(new THREE.Quaternion());

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { expression, pointer, state, reducedMotion } = useJXIAStore.getState();
    const target = EXPRESSION_PROFILES[expression] ?? EXPRESSION_PROFILES.Neutral;
    const damp = 1 - Math.exp(-8 * dt);

    // Smooth expression interpolation
    const s = smoothState.current;
    s.scaleX += (target.scaleX - s.scaleX) * damp;
    s.scaleY += (target.scaleY - s.scaleY) * damp;
    s.offsetY += (target.offsetY - s.offsetY) * damp;
    s.tiltL += (target.tiltL - s.tiltL) * damp;
    s.tiltR += (target.tiltR - s.tiltR) * damp;
    s.lidY += (target.lidY - s.lidY) * damp;
    s.emissiveIntensity += (target.emissiveIntensity - s.emissiveIntensity) * damp;

    // Independent blinking (suppressed when SLEEPING or reduced motion)
    let blinkScale = 1;
    if (state !== "SLEEPING" && !reducedMotion) {
      blinkTimer.current -= dt;
      if (blinkTimer.current <= 0 && !isBlinking.current) {
        isBlinking.current = true;
        blinkPhase.current = 0;
      }
      if (isBlinking.current) {
        blinkPhase.current += dt / 0.14;
        if (blinkPhase.current >= 1) {
          isBlinking.current = false;
          blinkTimer.current = 2.8 + Math.random() * 2.8;
          blinkScale = 1;
        } else {
          blinkScale = Math.abs(Math.cos(blinkPhase.current * Math.PI));
        }
      }
    }

    // Small idle saccades keep the gaze alive when the pointer is still.
    if (state === "IDLE" && !reducedMotion) {
      saccade.current.next -= dt;
      if (saccade.current.next <= 0) {
        saccade.current.x = (Math.random() - 0.5) * 0.8;
        saccade.current.y = (Math.random() - 0.5) * 0.5;
        saccade.current.next = 2.2 + Math.random() * 3.4;
      }
    } else {
      saccade.current.x *= 1 - damp;
      saccade.current.y *= 1 - damp;
    }

    // Smooth eye tracking clamped to natural angular bounds
    const lookGain = compact ? 0.022 : 0.036;
    const idleLook = state === "IDLE" && !reducedMotion;
    const targetLookX = reducedMotion || state === "SLEEPING" ? 0 : THREE.MathUtils.clamp(pointer.x, -1, 1) * lookGain + (idleLook ? saccade.current.x * lookGain : 0);
    const targetLookY = reducedMotion || state === "SLEEPING" ? 0 : THREE.MathUtils.clamp(pointer.y, -1, 1) * (lookGain * 0.65) + (idleLook ? saccade.current.y * lookGain * 0.65 : 0);
    smoothLook.current.x += (targetLookX - smoothLook.current.x) * damp;
    smoothLook.current.y += (targetLookY - smoothLook.current.y) * damp;

    const applyEye = (eye: THREE.Object3D | null, lid: THREE.Object3D | null, side: -1 | 1) => {
      if (eye) {
        const baseX = side * 0.112;
        const baseY = 0.015;
        eye.position.x = baseX + smoothLook.current.x;
        eye.position.y = baseY + s.offsetY + smoothLook.current.y;
        eye.scale.set(0.95 * s.scaleX, 1.28 * Math.max(0.12, s.scaleY * blinkScale), 0.38);
        eye.rotation.z = side < 0 ? s.tiltL : s.tiltR;

        if ((eye as THREE.Mesh).isMesh) {
          const mat = (eye as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat && "emissiveIntensity" in mat) {
            mat.emissiveIntensity = s.emissiveIntensity;
          }
        }
      }
      if (lid) {
        lid.position.y = 0.015 + s.lidY - (1 - blinkScale) * 0.048;
      }
    };

    const glbRoot = refs.gltfRoot?.current;
    if (glbRoot) {
      // Drive the GLB eyelid and eye bones instead of the procedural meshes.
      const blink = Math.max(0.08, blinkScale);
      const offsetNode = (node: THREE.Object3D | null, yaw?: number, pitch?: number, lidBlink?: number) => {
        if (!node) return;
        let base = baseNodes.current.get(node);
        if (!base) {
          base = { quaternion: node.quaternion.clone(), scale: node.scale.clone() };
          baseNodes.current.set(node, base);
        }
        if (lidBlink !== undefined) node.scale.set(base.scale.x, base.scale.y * lidBlink, base.scale.z);
        if (yaw !== undefined && pitch !== undefined) {
          scratchEuler.current.set(pitch, yaw, 0, "XYZ");
          scratchQuaternion.current.setFromEuler(scratchEuler.current);
          node.quaternion.copy(base.quaternion).multiply(scratchQuaternion.current);
        }
      };
      offsetNode(refs.lidL.current, undefined, undefined, blink);
      offsetNode(refs.lidR.current, undefined, undefined, blink);
      offsetNode(refs.eyeL.current, smoothLook.current.x * 2.6, -smoothLook.current.y * 2.6);
      offsetNode(refs.eyeR.current, smoothLook.current.x * 2.6, -smoothLook.current.y * 2.6);
    } else {
      applyEye(refs.eyeL.current, refs.lidL.current, -1);
      applyEye(refs.eyeR.current, refs.lidR.current, 1);
    }

    // Sync GLB morph targets, caching the morph meshes instead of traversing every frame.
    if (glbRoot) {
      if (morphCache.current.root !== glbRoot) {
        const meshes: THREE.Mesh[] = [];
        glbRoot.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (mesh.isMesh && mesh.morphTargetDictionary && mesh.morphTargetInfluences) meshes.push(mesh);
        });
        morphCache.current = { root: glbRoot, meshes };
      }
      for (const mesh of morphCache.current.meshes) {
        for (const [key, idx] of Object.entries(mesh.morphTargetDictionary!)) {
          const influence = mesh.morphTargetInfluences!;
          influence[idx] += ((key === expression ? 1 : 0) - influence[idx]) * damp;
        }
      }
    }
  });

  return null;
}
