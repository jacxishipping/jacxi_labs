"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { JXIAClip, useJXIAStore } from "@/store/jxiaStore";

export interface RigRefs {
  root: React.RefObject<THREE.Group | null>;
  body: React.RefObject<THREE.Group | null>;
  head: React.RefObject<THREE.Group | null>;
  armL: React.RefObject<THREE.Group | null>;
  armR: React.RefObject<THREE.Group | null>;
  ring: React.RefObject<THREE.Mesh | null>;
}

const ONE_SHOT_CLIPS: Set<JXIAClip> = new Set([
  "greeting_wave",
  "happy_bounce",
  "success_dance",
]);

/**
 * JXIAAnimationController
 * Handles crossfaded AnimationMixer playback when GLB clips exist AND
 * drives smooth procedural kinematics for the ceramic JXIA fallback rig.
 */
export function JXIAAnimationController({
  refs,
  mixer,
  actions,
  glbHead,
  compact = false,
}: {
  refs: RigRefs;
  mixer?: THREE.AnimationMixer | null;
  actions?: Record<string, THREE.AnimationAction | null>;
  glbHead?: THREE.Object3D | null;
  compact?: boolean;
}) {
  const activeClip = useJXIAStore((s) => s.clip);
  const currentActionRef = useRef<THREE.AnimationAction | null>(null);
  const clockRef = useRef(0);
  const gazeRef = useRef({ x: 0, y: 0 });
  const gazeOffsetRef = useRef(new THREE.Quaternion());
  const inverseGazeRef = useRef(new THREE.Quaternion());
  const gazeEulerRef = useRef(new THREE.Euler());
  const rootBaseRef = useRef<{ y: number; z: number } | null>(null);
  const ringOffsetRef = useRef(new THREE.Quaternion());
  const inverseRingOffsetRef = useRef(new THREE.Quaternion());
  const ringSpinRef = useRef(0);

  // Crossfade GLB NLA clips cleanly
  useEffect(() => {
    if (!mixer || !actions) return;
    const nextAction = actions[activeClip] ?? actions["idle_loop"];
    if (!nextAction || nextAction === currentActionRef.current) return;

    const fadeDuration = activeClip === "sleep_loop" ? 0.55 : activeClip.startsWith("point_") ? 0.2 : 0.3;
    nextAction.reset();
    nextAction.setLoop(
      ONE_SHOT_CLIPS.has(activeClip) ? THREE.LoopOnce : THREE.LoopRepeat,
      ONE_SHOT_CLIPS.has(activeClip) ? 1 : Infinity
    );
    nextAction.clampWhenFinished = ONE_SHOT_CLIPS.has(activeClip);
    nextAction.play();

    if (currentActionRef.current) {
      currentActionRef.current.crossFadeTo(nextAction, fadeDuration, true);
    }
    currentActionRef.current = nextAction;
  }, [activeClip, mixer, actions]);

  useEffect(() => {
    const root = refs.root.current;
    if (root) rootBaseRef.current = { y: root.position.y, z: root.rotation.z };
  }, [compact, refs.root]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { state, clip, pointer, reducedMotion } = useJXIAStore.getState();
    clockRef.current += reducedMotion ? dt * 0.18 : dt;
    const t = clockRef.current;

    if (mixer) {
      const root = refs.root.current;
      const ring = refs.ring.current;
      // Remove the prior additive offset first: a held mixer pose may not rewrite its quaternion every frame.
      if (glbHead) glbHead.quaternion.multiply(inverseGazeRef.current.copy(gazeOffsetRef.current).invert());
      if (ring) ring.quaternion.multiply(inverseRingOffsetRef.current.copy(ringOffsetRef.current).invert());
      // Reduced motion keeps a near-static pose instead of continuing full ambient animation.
      mixer.update(reducedMotion ? dt * 0.05 : dt);
      if (root) {
        rootBaseRef.current ??= { y: root.position.y, z: root.rotation.z };
        const base = rootBaseRef.current;
        const float = reducedMotion ? 0 : clip === "greeting_wave" ? Math.sin(t * 5.2) * 0.026 : clip === "idle_loop" ? Math.sin(t * 1.55) * 0.016 : 0;
        const sway = reducedMotion ? 0 : clip === "greeting_wave" ? Math.sin(t * 4.3) * 0.035 : clip === "idle_loop" ? Math.sin(t * 0.82) * 0.012 : 0;
        root.position.y = base.y + float;
        root.rotation.z = base.z + sway;
      }
      if (ring) {
        const spinRate = reducedMotion ? 0 : clip === "greeting_wave" ? 0.24 : clip === "idle_loop" ? 0.08 : 0.12;
        ringSpinRef.current += dt * spinRate;
        gazeEulerRef.current.set(0, 0, ringSpinRef.current, "XYZ");
        ringOffsetRef.current.setFromEuler(gazeEulerRef.current);
        ring.quaternion.multiply(ringOffsetRef.current);
      }
      if (glbHead) {
        const targetX = reducedMotion || state === "SLEEPING" ? 0 : -THREE.MathUtils.clamp(pointer.y, -1, 1) * 0.12;
        const targetY = reducedMotion || state === "SLEEPING" ? 0 : THREE.MathUtils.clamp(pointer.x, -1, 1) * (compact ? 0.12 : 0.22);
        gazeRef.current.x = THREE.MathUtils.damp(gazeRef.current.x, targetX, 7.5, dt);
        gazeRef.current.y = THREE.MathUtils.damp(gazeRef.current.y, targetY, 7.5, dt);
        gazeEulerRef.current.set(gazeRef.current.x, gazeRef.current.y, 0, "XYZ");
        gazeOffsetRef.current.setFromEuler(gazeEulerRef.current);
        glbHead.quaternion.multiply(gazeOffsetRef.current);
      }
      return;
    }

    const damp = 1 - Math.exp(-7.5 * dt);

    const root = refs.root.current;
    const body = refs.body.current;
    const head = refs.head.current;
    const armL = refs.armL.current;
    const armR = refs.armR.current;
    const ring = refs.ring.current;

    if (!root || !body || !head || !armL || !armR || !ring) return;

    // Base neutral targets
    let bodyY = Math.sin(t * 1.9) * (reducedMotion ? 0.008 : 0.032);
    let bodyRotY = reducedMotion ? 0 : THREE.MathUtils.clamp(pointer.x, -1, 1) * (compact ? 0.12 : 0.18);
    let bodyRotX = 0;
    let bodyRotZ = reducedMotion ? 0 : Math.sin(t * 1.25) * 0.01;

    let headRotX = reducedMotion ? 0 : -THREE.MathUtils.clamp(pointer.y, -1, 1) * 0.12;
    let headRotY = reducedMotion ? 0 : THREE.MathUtils.clamp(pointer.x, -1, 1) * 0.22;
    let headRotZ = Math.sin(t * 0.9) * (reducedMotion ? 0 : 0.025);

    let armLRotX = Math.sin(t * 1.5) * 0.04;
    let armLRotZ = 0.14;
    let armRRotX = -Math.sin(t * 1.5) * 0.04;
    let armRRotZ = -0.14;

    let ringSpin = t * (reducedMotion ? 0.08 : 0.35);
    let ringY = 1.38 + Math.sin(t * 1.6 + 0.6) * (reducedMotion ? 0.008 : 0.038);

    // State-driven poses mirroring the 11 Blender NLA clips
    switch (clip) {
      case "greeting_wave":
        armRRotZ = -2.05 + Math.sin(t * 9.5) * 0.28;
        armRRotX = -0.25;
        headRotZ = 0.12;
        bodyY = Math.abs(Math.sin(t * 4.0)) * 0.05;
        bodyRotY = Math.sin(t * 2.2) * 0.075;
        bodyRotZ = reducedMotion ? 0 : Math.sin(t * 4.6) * 0.032;
        break;
      case "happy_bounce":
        bodyY = Math.abs(Math.sin(t * 6.4)) * 0.12;
        armLRotZ = 0.65 + Math.sin(t * 6.4) * 0.18;
        armRRotZ = -0.65 - Math.sin(t * 6.4) * 0.18;
        break;
      case "success_dance":
        bodyY = Math.abs(Math.sin(t * 7.2)) * 0.14;
        bodyRotY = Math.sin(t * 3.6) * 0.28;
        armLRotZ = 1.45 + Math.sin(t * 7.2) * 0.35;
        armRRotZ = -1.45 - Math.sin(t * 7.2) * 0.35;
        ringSpin = t * 1.6;
        break;
      case "curious_tilt":
        headRotZ = 0.26;
        headRotX = 0.08;
        armRRotZ = -0.28;
        break;
      case "thinking_pose":
        headRotX = 0.16;
        headRotY = -0.16;
        headRotZ = 0.08;
        armRRotX = -0.95;
        armRRotZ = -0.45;
        ringSpin = t * 0.85;
        break;
      case "listening_pose":
        bodyRotX = 0.08;
        headRotZ = -0.14;
        headRotX = -0.05;
        armLRotZ = 0.24;
        armRRotZ = -0.24;
        break;
      case "explaining_gesture":
        armLRotX = -0.42 + Math.sin(t * 3.4) * 0.18;
        armLRotZ = 0.34 + Math.cos(t * 3.4) * 0.12;
        armRRotX = -0.46 + Math.cos(t * 3.4) * 0.18;
        armRRotZ = -0.34 - Math.sin(t * 3.4) * 0.12;
        break;
      case "point_left":
        armLRotZ = 1.42;
        armLRotX = -0.12;
        headRotY = 0.34;
        bodyRotY = 0.22;
        break;
      case "point_right":
        armRRotZ = -1.42;
        armRRotX = -0.12;
        headRotY = -0.34;
        bodyRotY = -0.22;
        break;
      case "sleep_loop":
        bodyY = -0.05 + Math.sin(t * 1.1) * 0.015;
        headRotX = 0.28;
        headRotZ = 0.1;
        armLRotZ = 0.06;
        armRRotZ = -0.06;
        ringY = 1.24 + Math.sin(t * 1.1) * 0.015;
        ringSpin = t * 0.06;
        break;
      default:
        break;
    }

    if (state === "SLEEPING") {
      bodyRotY = 0;
    }

    body.position.y += (bodyY - body.position.y) * damp;
    body.rotation.y += (bodyRotY - body.rotation.y) * damp;
    body.rotation.x += (bodyRotX - body.rotation.x) * damp;
    body.rotation.z += (bodyRotZ - body.rotation.z) * damp;

    head.rotation.x += (headRotX - head.rotation.x) * damp;
    head.rotation.y += (headRotY - head.rotation.y) * damp;
    head.rotation.z += (headRotZ - head.rotation.z) * damp;

    armL.rotation.x += (armLRotX - armL.rotation.x) * damp;
    armL.rotation.z += (armLRotZ - armL.rotation.z) * damp;
    armR.rotation.x += (armRRotX - armR.rotation.x) * damp;
    armR.rotation.z += (armRRotZ - armR.rotation.z) * damp;

    ring.position.y += (ringY - ring.position.y) * damp;
    ring.rotation.z = ringSpin;
  });

  return null;
}
