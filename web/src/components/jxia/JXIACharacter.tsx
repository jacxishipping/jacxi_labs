"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { JXIAAnimationController } from "./JXIAAnimationController";
import { JXIAExpressionController } from "./JXIAExpressionController";

const MODEL_URL = "/models/jxia.glb";

useGLTF.preload(MODEL_URL);

interface JXIACharacterProps {
  compact?: boolean;
  onPointerOver?: (event: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (event: ThreeEvent<PointerEvent>) => void;
  onClick?: (event: ThreeEvent<PointerEvent>) => void;
}

/**
 * Shared Ceramic PBR Materials (JacxiLabs exact tokens)
 */
function useCeramicMaterials() {
  return useMemo(() => {
    const ceramic = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#F8FAFC"),
      roughness: 0.18,
      metalness: 0.0,
      clearcoat: 0.78,
      clearcoatRoughness: 0.06,
    });
    const joint = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0F172A"),
      roughness: 0.36,
      metalness: 0.25,
    });
    const visor = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#060A14"),
      roughness: 0.04,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
    });
    const eye = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#8B5CF6"),
      emissive: new THREE.Color("#8B5CF6"),
      emissiveIntensity: 1.4,
      roughness: 0.08,
      metalness: 0.0,
      toneMapped: false,
    });
    const indigo = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#6366F1"),
      emissive: new THREE.Color("#6366F1"),
      emissiveIntensity: 0.5,
      roughness: 0.22,
      metalness: 0.35,
    });
    const ring = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#6366F1"),
      emissive: new THREE.Color("#7772D8"),
      emissiveIntensity: 0.72,
      roughness: 0.12,
      metalness: 0.2,
    });
    return { ceramic, joint, visor, eye, indigo, ring };
  }, []);
}

/**
 * Loaded GLB branch — activates automatically once /public/models/jxia.glb exists.
 */
function JXIAGlbModel({ compact, onPointerOver, onPointerOut, onClick }: JXIACharacterProps) {
  const gltf = useGLTF(MODEL_URL);
  const rootRef = useRef<THREE.Group | null>(null);
  const bodyRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const armLRef = useRef<THREE.Group | null>(null);
  const armRRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const chestRef = useRef<THREE.Mesh | null>(null);
  const eyeLRef = useRef<THREE.Object3D | null>(null);
  const eyeRRef = useRef<THREE.Object3D | null>(null);
  const lidLRef = useRef<THREE.Object3D | null>(null);
  const lidRRef = useRef<THREE.Object3D | null>(null);

  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf.scene]);
  const actions = useMemo(() => {
    const map: Record<string, THREE.AnimationAction> = {};
    gltf.animations.forEach((clip) => {
      map[clip.name] = mixer.clipAction(clip);
    });
    return map;
  }, [gltf.animations, mixer]);

  useEffect(() => {
    eyeLRef.current = gltf.scene.getObjectByName("Eye_L") ?? null;
    eyeRRef.current = gltf.scene.getObjectByName("Eye_R") ?? null;
    lidLRef.current = gltf.scene.getObjectByName("Lid_L") ?? null;
    lidRRef.current = gltf.scene.getObjectByName("Lid_R") ?? null;
    ringRef.current = (gltf.scene.getObjectByName("JXIA_Energy_Ring") as THREE.Mesh | undefined) ?? null;
    chestRef.current = (gltf.scene.getObjectByName("JXIA_Chest_Emblem") as THREE.Mesh | undefined) ?? null;
  }, [gltf.scene]);

  useEffect(() => () => {
    mixer.stopAllAction();
    mixer.uncacheRoot(gltf.scene);
  }, [gltf.scene, mixer]);

  return (
    <group
      ref={rootRef}
      scale={compact ? 1.15 : 1.0}
      position={[0, compact ? -0.95 : -0.92, 0]}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onClick={onClick}
    >
      <primitive object={gltf.scene} />
      <JXIAAnimationController
        refs={{ root: rootRef, body: bodyRef, head: headRef, armL: armLRef, armR: armRRef, ring: ringRef }}
        mixer={mixer}
        actions={actions}
        glbHead={gltf.scene.getObjectByName("Head")}
        compact={compact}
      />
      <JXIAExpressionController
        refs={{ eyeL: eyeLRef, eyeR: eyeRRef, lidL: lidLRef, lidR: lidRRef, gltfRoot: rootRef, ring: ringRef, chest: chestRef }}
        compact={compact}
      />
    </group>
  );
}

/**
 * Graceful Procedural Ceramic JXIA Fallback
 * Matches the Blender build_jxia.py silhouette, materials, head ornaments,
 * glossy black visor faceplate, luminous violet eyes + eyelids, and JX ring.
 */
function JXIAProceduralCeramic({
  compact,
  onPointerOver,
  onPointerOut,
  onClick,
}: JXIACharacterProps) {
  const mats = useCeramicMaterials();
  const rootRef = useRef<THREE.Group | null>(null);
  const bodyRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const armLRef = useRef<THREE.Group | null>(null);
  const armRRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const chestRef = useRef<THREE.Mesh | null>(null);
  const eyeLRef = useRef<THREE.Object3D | null>(null);
  const eyeRRef = useRef<THREE.Object3D | null>(null);
  const lidLRef = useRef<THREE.Object3D | null>(null);
  const lidRRef = useRef<THREE.Object3D | null>(null);

  // Clean curved head ornament tubes
  const ornamentGeoL = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0.22, -0.02),
      new THREE.Vector3(-0.37, 0.36, -0.06),
      new THREE.Vector3(-0.41, 0.54, -0.09),
      new THREE.Vector3(-0.32, 0.65, -0.06),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.036, 12, false);
  }, []);

  const ornamentGeoR = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 0.22, -0.02),
      new THREE.Vector3(0.37, 0.36, -0.06),
      new THREE.Vector3(0.41, 0.54, -0.09),
      new THREE.Vector3(0.32, 0.65, -0.06),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.036, 12, false);
  }, []);

  return (
    <group
      ref={rootRef}
      scale={compact ? 1.15 : 1.0}
      position={[0, compact ? -0.95 : -0.92, 0]}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onClick={onClick}
    >
      <group ref={bodyRef}>
        {/* Floating JX orbital energy ring */}
        <mesh
          ref={ringRef}
          position={[0, 1.38, -0.04]}
          rotation={[Math.PI * 0.41, 0.28, 0]}
          material={mats.ring}
        >
          <torusGeometry args={[0.58, 0.014, 16, 72]} />
        </mesh>

        {/* Sculpted rounded ceramic torso */}
        <mesh position={[0, 0.80, 0]} scale={[1.08, 1.12, 0.90]} material={mats.ceramic} castShadow receiveShadow>
          <sphereGeometry args={[0.23, 36, 28]} />
        </mesh>

        {/* Subtle geometric JX chest emblem */}
        <mesh ref={chestRef} position={[0, 0.88, 0.205]} rotation={[0, 0, Math.PI * 0.25]} material={mats.indigo}>
          <boxGeometry args={[0.056, 0.056, 0.014]} />
        </mesh>

        {/* Neck collar */}
        <mesh position={[0, 1.05, 0]} material={mats.joint}>
          <cylinderGeometry args={[0.088, 0.10, 0.09, 24]} />
        </mesh>

        {/* Articulated Left Arm */}
        <group ref={armLRef} position={[-0.275, 0.94, 0]}>
          <mesh material={mats.joint}>
            <sphereGeometry args={[0.062, 18, 14]} />
          </mesh>
          <mesh position={[-0.045, -0.17, 0]} scale={[0.82, 1.85, 0.82]} material={mats.ceramic} castShadow>
            <sphereGeometry args={[0.072, 24, 18]} />
          </mesh>
          <mesh position={[-0.06, -0.37, 0.015]} scale={[0.84, 1.25, 0.78]} material={mats.ceramic} castShadow>
            <sphereGeometry args={[0.062, 20, 16]} />
          </mesh>
        </group>

        {/* Articulated Right Arm */}
        <group ref={armRRef} position={[0.275, 0.94, 0]}>
          <mesh material={mats.joint}>
            <sphereGeometry args={[0.062, 18, 14]} />
          </mesh>
          <mesh position={[0.045, -0.17, 0]} scale={[0.82, 1.85, 0.82]} material={mats.ceramic} castShadow>
            <sphereGeometry args={[0.072, 24, 18]} />
          </mesh>
          <mesh position={[0.06, -0.37, 0.015]} scale={[0.84, 1.25, 0.78]} material={mats.ceramic} castShadow>
            <sphereGeometry args={[0.062, 20, 16]} />
          </mesh>
        </group>

        {/* Legs & Sculpted Feet */}
        {([-1, 1] as const).map((side) => (
          <group key={side} position={[0.116 * side, 0.50, 0]}>
            <mesh material={mats.joint}>
              <sphereGeometry args={[0.062, 16, 12]} />
            </mesh>
            <mesh position={[0, -0.17, 0]} scale={[0.92, 1.95, 0.92]} material={mats.ceramic} castShadow>
              <sphereGeometry args={[0.075, 22, 16]} />
            </mesh>
            <mesh position={[0, -0.41, 0.04]} scale={[0.92, 0.62, 1.42]} material={mats.ceramic} castShadow receiveShadow>
              <sphereGeometry args={[0.086, 22, 14]} />
            </mesh>
          </group>
        ))}

        {/* Head Assembly */}
        <group ref={headRef} position={[0, 1.36, 0]}>
          {/* Ceramic Head Shell */}
          <mesh scale={[1.18, 0.96, 0.96]} material={mats.ceramic} castShadow receiveShadow>
            <sphereGeometry args={[0.315, 40, 32]} />
          </mesh>

          {/* Curved Head Ornaments */}
          <mesh geometry={ornamentGeoL} material={mats.ceramic} castShadow />
          <mesh geometry={ornamentGeoR} material={mats.ceramic} castShadow />
          <mesh position={[-0.32, 0.65, -0.06]} material={mats.indigo}>
            <sphereGeometry args={[0.03, 14, 12]} />
          </mesh>
          <mesh position={[0.32, 0.65, -0.06]} material={mats.indigo}>
            <sphereGeometry args={[0.03, 14, 12]} />
          </mesh>

          {/* Glossy Black Curved Visor Faceplate */}
          <mesh position={[0, 0.01, 0.125]} scale={[1.05, 0.68, 0.62]} material={mats.visor}>
            <sphereGeometry args={[0.29, 36, 24]} />
          </mesh>

          {/* Independent Luminous Violet Eyes */}
          <mesh ref={eyeLRef} position={[-0.112, 0.015, 0.285]} scale={[0.95, 1.28, 0.38]} material={mats.eye}>
            <sphereGeometry args={[0.052, 24, 18]} />
          </mesh>
          <mesh ref={eyeRRef} position={[0.112, 0.015, 0.285]} scale={[0.95, 1.28, 0.38]} material={mats.eye}>
            <sphereGeometry args={[0.052, 24, 18]} />
          </mesh>

          {/* Upper Eyelid Shells for Clean Blinking */}
          <mesh ref={lidLRef} position={[-0.112, 0.072, 0.29]} scale={[1.08, 0.34, 0.42]} material={mats.visor}>
            <sphereGeometry args={[0.058, 18, 12]} />
          </mesh>
          <mesh ref={lidRRef} position={[0.112, 0.072, 0.29]} scale={[1.08, 0.34, 0.42]} material={mats.visor}>
            <sphereGeometry args={[0.058, 18, 12]} />
          </mesh>
        </group>
      </group>

      <JXIAAnimationController
        refs={{ root: rootRef, body: bodyRef, head: headRef, armL: armLRef, armR: armRRef, ring: ringRef }}
        compact={compact}
      />
      <JXIAExpressionController
        refs={{ eyeL: eyeLRef, eyeR: eyeRRef, lidL: lidLRef, lidR: lidRRef, ring: ringRef, chest: chestRef }}
        compact={compact}
      />
    </group>
  );
}

class ModelBoundary extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * JXIACharacter
 * Preloads the official GLB and renders it inside the shared canvas, with the
 * procedural ceramic character as both the loading state and the error fallback.
 */
export function JXIACharacter(props: JXIACharacterProps) {
  return (
    <ModelBoundary fallback={<JXIAProceduralCeramic {...props} />}>
      <Suspense fallback={<JXIAProceduralCeramic {...props} />}>
        <JXIAGlbModel {...props} />
      </Suspense>
    </ModelBoundary>
  );
}
