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
  ring?: React.RefObject<THREE.Mesh | null>;
  chest?: React.RefObject<THREE.Mesh | null>;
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

type BaseNode = { quaternion: THREE.Quaternion; scale: THREE.Vector3; position: THREE.Vector3 };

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
 * Blends expressions across the GLB and procedural rigs, then layers in natural
 * gaze, blinking, and state-aware light from the eyes, chest emblem, and ring.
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
  const baseNodes = useRef(new WeakMap<THREE.Object3D, BaseNode>());
  const baseEmissive = useRef(new WeakMap<THREE.Material, number>());
  const morphCache = useRef<{ root: THREE.Object3D | null; meshes: THREE.Mesh[] }>({ root: null, meshes: [] });
  const smoothGlow = useRef(1);
  const scratchEuler = useRef(new THREE.Euler());
  const scratchQuaternion = useRef(new THREE.Quaternion());

  useFrame((frame, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { expression, pointer, state, reducedMotion } = useJXIAStore.getState();
    const target = EXPRESSION_PROFILES[expression] ?? EXPRESSION_PROFILES.Neutral;
    const damp = 1 - Math.exp(-8 * dt);

    const s = smoothState.current;
    s.scaleX += (target.scaleX - s.scaleX) * damp;
    s.scaleY += (target.scaleY - s.scaleY) * damp;
    s.offsetY += (target.offsetY - s.offsetY) * damp;
    s.tiltL += (target.tiltL - s.tiltL) * damp;
    s.tiltR += (target.tiltR - s.tiltR) * damp;
    s.lidY += (target.lidY - s.lidY) * damp;
    s.emissiveIntensity += (target.emissiveIntensity - s.emissiveIntensity) * damp;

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

    const lookGain = compact ? 0.022 : 0.036;
    const idleLook = state === "IDLE" && !reducedMotion;
    const targetLookX = reducedMotion || state === "SLEEPING" ? 0 : THREE.MathUtils.clamp(pointer.x, -1, 1) * lookGain + (idleLook ? saccade.current.x * lookGain : 0);
    const targetLookY = reducedMotion || state === "SLEEPING" ? 0 : THREE.MathUtils.clamp(pointer.y, -1, 1) * (lookGain * 0.65) + (idleLook ? saccade.current.y * lookGain * 0.65 : 0);
    smoothLook.current.x += (targetLookX - smoothLook.current.x) * damp;
    smoothLook.current.y += (targetLookY - smoothLook.current.y) * damp;

    const pulse = reducedMotion ? 0 : Math.sin(frame.clock.elapsedTime * (state === "SLEEPING" ? 1.1 : 4.2));
    const glowTarget = state === "GREETING" || state === "HAPPY"
      ? 1.36 + pulse * 0.16
      : state === "CURIOUS" || state === "LISTENING"
        ? 1.16 + pulse * 0.05
        : state === "THINKING" || state === "SLEEPING"
          ? 0.72 + pulse * 0.035
          : state === "POINTING" || state === "EXPLAINING"
            ? 1.12 + pulse * 0.045
            : 1 + pulse * 0.025;
    smoothGlow.current += (glowTarget - smoothGlow.current) * damp;

    const ensureBase = (node: THREE.Object3D): BaseNode => {
      let base = baseNodes.current.get(node);
      if (!base) {
        base = { quaternion: node.quaternion.clone(), scale: node.scale.clone(), position: node.position.clone() };
        baseNodes.current.set(node, base);
      }
      return base;
    };

    const setEmissive = (node: THREE.Object3D | null, intensity: number, multiplier = 1, relative = true) => {
      const mesh = node as THREE.Mesh | null;
      if (!mesh?.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (!("emissiveIntensity" in material)) continue;
        let base = baseEmissive.current.get(material);
        if (base === undefined) {
          base = (material as THREE.MeshStandardMaterial).emissiveIntensity;
          baseEmissive.current.set(material, base);
        }
        (material as THREE.MeshStandardMaterial).emissiveIntensity = relative ? base * intensity * multiplier : intensity * multiplier;
      }
    };

    const applyProceduralEye = (eye: THREE.Object3D | null, lid: THREE.Object3D | null, side: -1 | 1) => {
      if (eye) {
        eye.position.x = side * 0.112 + smoothLook.current.x;
        eye.position.y = 0.015 + s.offsetY + smoothLook.current.y;
        eye.scale.set(0.95 * s.scaleX, 1.28 * Math.max(0.12, s.scaleY * blinkScale), 0.38);
        eye.rotation.z = side < 0 ? s.tiltL : s.tiltR;
        setEmissive(eye, s.emissiveIntensity, 1, false);
      }
      if (lid) lid.position.y = 0.015 + s.lidY - (1 - blinkScale) * 0.048;
    };

    const applyGlbEye = (eye: THREE.Object3D | null, side: -1 | 1) => {
      if (!eye) return;
      const base = ensureBase(eye);
      eye.position.set(base.position.x, base.position.y + s.offsetY * 0.45, base.position.z);
      eye.scale.set(base.scale.x * s.scaleX, base.scale.y * Math.max(0.12, s.scaleY * blinkScale), base.scale.z);
      scratchEuler.current.set(-smoothLook.current.y * 2.6, smoothLook.current.x * 2.6, side < 0 ? s.tiltL : s.tiltR, "XYZ");
      scratchQuaternion.current.setFromEuler(scratchEuler.current);
      eye.quaternion.copy(base.quaternion).multiply(scratchQuaternion.current);
      setEmissive(eye, s.emissiveIntensity, 1, false);
    };

    const applyGlbLid = (lid: THREE.Object3D | null) => {
      if (!lid) return;
      const base = ensureBase(lid);
      lid.position.set(base.position.x, base.position.y + (s.lidY - EXPRESSION_PROFILES.Neutral.lidY) * 0.45, base.position.z);
      lid.scale.set(base.scale.x, base.scale.y * Math.max(0.08, blinkScale), base.scale.z);
      lid.quaternion.copy(base.quaternion);
    };

    const glbRoot = refs.gltfRoot?.current;
    if (glbRoot) {
      applyGlbEye(refs.eyeL.current, -1);
      applyGlbEye(refs.eyeR.current, 1);
      applyGlbLid(refs.lidL.current);
      applyGlbLid(refs.lidR.current);
    } else {
      applyProceduralEye(refs.eyeL.current, refs.lidL.current, -1);
      applyProceduralEye(refs.eyeR.current, refs.lidR.current, 1);
    }

    setEmissive(refs.ring?.current ?? null, smoothGlow.current);
    setEmissive(refs.chest?.current ?? null, smoothGlow.current, 1.12);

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
