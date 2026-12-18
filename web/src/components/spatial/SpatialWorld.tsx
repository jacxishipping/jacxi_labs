"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { JXIACharacter } from "@/components/jxia/JXIACharacter";
import { destinations } from "@/data/destinations";
import { useJXIAStore } from "@/store/jxiaStore";

const portalX = [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5];
const portalZ = -2.1;
const mobilePortals: [number, number][] = [
  [-1.28, -2.3], [1.28, -2.3], [-1.28, -5.9], [1.28, -5.9], [-1.28, -9.5], [1.28, -9.5],
];

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth01 = (value: number) => value * value * (3 - 2 * value);

type JourneyPhase = "idle" | "forward" | "reverse" | "arrived";
type Props = {
  phase: JourneyPhase;
  destinationSlug: string | null;
  quietMotion: boolean;
  theme: "light" | "dark";
  storyProgress: MutableRefObject<number>;
  onSelect: (slug: string) => void;
  onArrive: (phase: JourneyPhase) => void;
  onReady: () => void;
  onFailure: () => void;
};

type Vec3 = [number, number, number];

function Strut({ from, to, radius = 0.035, color = "#a29784" }: { from: Vec3; to: Vec3; radius?: number; color?: string }) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const axis = end.clone().sub(start);
  const position = start.clone().add(end).multiplyScalar(0.5);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize());
  return (
    <mesh position={position} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, axis.length(), 10]} />
      <meshStandardMaterial color={color} metalness={0.48} roughness={0.3} />
    </mesh>
  );
}

function RoomArtwork({ index, mobile }: { index: number; mobile: boolean }) {
  const focusZ = mobile ? -1.58 : -3.28;

  if (index === 0) {
    return (
      <group>
        <mesh position={[0, 0.23, focusZ]} castShadow receiveShadow>
          <cylinderGeometry args={[0.78, 0.9, 0.34, 10]} /><meshStandardMaterial color="#bcb7ae" roughness={0.72} />
        </mesh>
        <mesh position={[0, 1.62, focusZ]} castShadow>
          <torusGeometry args={[0.78, 0.075, 14, 64]} /><meshStandardMaterial color="#f1eee7" metalness={0.1} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.62, focusZ]} rotation={[1.08, 0.28, -0.34]} castShadow>
          <torusGeometry args={[0.64, 0.026, 10, 56]} /><meshStandardMaterial color="#c6b79f" metalness={0.55} roughness={0.24} />
        </mesh>
        <mesh position={[0, 1.62, focusZ + 0.08]}>
          <torusGeometry args={[0.56, 0.026, 10, 64]} /><meshStandardMaterial color="#625bd5" emissive="#625bd5" emissiveIntensity={0.16} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.62, focusZ - 0.04]} castShadow>
          <icosahedronGeometry args={[0.28, 2]} /><meshStandardMaterial color="#d8d4cb" metalness={0.12} roughness={0.26} />
        </mesh>
        <mesh position={[-0.69, 0.48, focusZ + 0.18]} castShadow><boxGeometry args={[0.26, 0.22, 0.24]} /><meshStandardMaterial color="#e8e5de" roughness={0.5} /></mesh>
        <mesh position={[0.7, 0.54, focusZ - 0.2]} castShadow><boxGeometry args={[0.22, 0.34, 0.22]} /><meshStandardMaterial color="#a9a49c" roughness={0.62} /></mesh>
      </group>
    );
  }

  if (index === 1) {
    const nodes: Vec3[] = [
      [-0.72, 0.86, focusZ + 0.42], [0, 1.78, focusZ], [0.72, 1.04, focusZ - 0.38],
      [0.52, 0.62, focusZ + 0.48], [-0.5, 0.62, focusZ - 0.46],
    ];
    const edges: [number, number][] = [[0, 1], [1, 2], [1, 3], [1, 4], [0, 3], [2, 3]];
    return (
      <group>
        <mesh position={[0, 0.2, focusZ]} castShadow receiveShadow><boxGeometry args={[1.9, 0.28, mobile ? 1.65 : 2.2]} /><meshStandardMaterial color="#c7bcaa" roughness={0.56} /></mesh>
        {edges.map(([a, b], edge) => <Strut key={`edge-${edge}`} from={nodes[a]} to={nodes[b]} radius={edge < 4 ? 0.034 : 0.022} color={edge === 1 ? "#77737e" : "#aaa59d"} />)}
        {nodes.map((point, node) => (
          <mesh key={`node-${node}`} position={point} castShadow>
            <icosahedronGeometry args={[node === 1 ? 0.19 : 0.14, 1]} />
            <meshStandardMaterial color={node === 1 ? "#d9d5cc" : "#f0ede6"} metalness={0.12} roughness={0.34} />
          </mesh>
        ))}
        <mesh position={[0, 1.78, focusZ + 0.17]}><sphereGeometry args={[0.075, 16, 12]} /><meshBasicMaterial color="#625bd5" /></mesh>
      </group>
    );
  }

  if (index === 2) {
    return (
      <group>
        {[-0.54, 0.54].map((x, item) => {
          const z = focusZ + (item === 0 ? 0.48 : -0.48);
          return (
            <group key={`display-${item}`}>
              <mesh position={[x, 0.2, z]} castShadow><boxGeometry args={[0.66, 0.34, 0.62]} /><meshStandardMaterial color="#c2bdb4" roughness={0.62} /></mesh>
              <mesh position={[x, 0.86, z]} castShadow><boxGeometry args={[0.72, 1.02, 0.12]} /><meshStandardMaterial color="#716d77" metalness={0.27} roughness={0.38} /></mesh>
              <mesh position={[x, 0.86, z + 0.067]}><boxGeometry args={[0.55, 0.72, 0.018]} /><meshStandardMaterial color="#e9e3d8" roughness={0.38} /></mesh>
              <mesh position={[x, 1.22, z + 0.082]}><boxGeometry args={[0.31, 0.025, 0.012]} /><meshBasicMaterial color="#625bd5" /></mesh>
              <mesh position={[x - 0.16, 0.55, z + 0.083]}><boxGeometry args={[0.08, 0.08, 0.015]} /><meshBasicMaterial color="#80796d" /></mesh>
              <mesh position={[x - 0.04, 0.92, z + 0.084]}><boxGeometry args={[0.34, 0.016, 0.008]} /><meshBasicMaterial color="#918b80" /></mesh>
              <mesh position={[x + 0.06, 0.76, z + 0.084]}><boxGeometry args={[0.23, 0.018, 0.008]} /><meshBasicMaterial color="#625bd5" transparent opacity={0.75} /></mesh>
              <mesh position={[x - 0.08, 0.64, z + 0.084]}><boxGeometry args={[0.16, 0.014, 0.008]} /><meshBasicMaterial color="#b2aa9d" /></mesh>
            </group>
          );
        })}
        <mesh position={[0, 0.14, focusZ]} receiveShadow><boxGeometry args={[1.8, 0.2, mobile ? 2.1 : 3.1]} /><meshStandardMaterial color="#e7e4dc" roughness={0.78} /></mesh>
      </group>
    );
  }

  if (index === 3) {
    return (
      <group>
        {[-0.52, 0.52].map((x, rack) => (
          <group key={`rack-${rack}`}>
            <mesh position={[x, 1.25, focusZ]} castShadow receiveShadow><boxGeometry args={[0.76, 2.42, 0.54]} /><meshStandardMaterial color="#77737d" metalness={0.24} roughness={0.48} /></mesh>
            <mesh position={[x, 1.26, focusZ + 0.29]}><boxGeometry args={[0.61, 2.17, 0.028]} /><meshStandardMaterial color="#d9d6ce" roughness={0.5} /></mesh>
            {[0.48, 0.89, 1.3, 1.71, 2.12].map((y, shelf) => (
              <group key={`shelf-${shelf}`}>
                <mesh position={[x, y, focusZ + 0.32]}><boxGeometry args={[0.56, 0.17, 0.035]} /><meshStandardMaterial color={shelf === 2 && rack === 0 ? "#8a8378" : "#b7ad9f"} metalness={0.22} roughness={0.34} /></mesh>
                <mesh position={[x, y, focusZ + 0.355]}><boxGeometry args={[0.5, 0.11, 0.045]} /><meshStandardMaterial color="#303139" metalness={0.32} roughness={0.34} /></mesh>
                <mesh position={[x - 0.2, y, focusZ + 0.382]}><boxGeometry args={[0.022, 0.022, 0.008]} /><meshBasicMaterial color="#625bd5" /></mesh>
                <mesh position={[x + 0.1, y, focusZ + 0.382]}><boxGeometry args={[0.18, 0.012, 0.008]} /><meshBasicMaterial color="#b6ad9e" /></mesh>
              </group>
            ))}
          </group>
        ))}
        <mesh position={[0, 0.18, focusZ]} castShadow><boxGeometry args={[1.88, 0.3, mobile ? 1.75 : 2.05]} /><meshStandardMaterial color="#bdb8af" roughness={0.68} /></mesh>
        <mesh position={[0, 2.63, focusZ - 0.12]}><boxGeometry args={[1.12, 0.022, 0.04]} /><meshBasicMaterial color="#625bd5" transparent opacity={0.42} /></mesh>
      </group>
    );
  }

  if (index === 4) {
    const center: Vec3 = [0, 1.86, focusZ];
    return (
      <group>
        <mesh position={[0, 0.22, focusZ]} castShadow><cylinderGeometry args={[0.74, 0.88, 0.34, 10]} /><meshStandardMaterial color="#bdb8af" roughness={0.65} /></mesh>
        <mesh position={center} rotation={[0.16, 0, -0.18]} castShadow><torusGeometry args={[0.78, 0.09, 14, 64]} /><meshStandardMaterial color="#d9d5cc" metalness={0.17} roughness={0.32} /></mesh>
        <mesh position={[0, 1.86, focusZ + 0.07]} rotation={[0.16, 0, -0.18]}><torusGeometry args={[0.55, 0.035, 10, 56]} /><meshStandardMaterial color="#625bd5" metalness={0.22} roughness={0.32} /></mesh>
        <mesh position={center} rotation={[1.06, 0.24, 0.6]} castShadow><torusGeometry args={[0.62, 0.032, 10, 56]} /><meshStandardMaterial color="#a89b86" metalness={0.56} roughness={0.25} /></mesh>
        <mesh position={center} rotation={[-0.48, 0.92, 0.18]}><torusGeometry args={[0.48, 0.024, 10, 56]} /><meshStandardMaterial color="#d1c7b8" metalness={0.44} roughness={0.28} /></mesh>
        <mesh position={[0, 1.86, focusZ + 0.16]} castShadow><sphereGeometry args={[0.3, 28, 22]} /><meshStandardMaterial color="#8d8991" metalness={0.36} roughness={0.22} /></mesh>
        <Strut from={[0, 0.48, focusZ]} to={[-0.76, 0.08, focusZ + 0.34]} radius={0.045} color="#85818a" />
        <Strut from={[0, 0.48, focusZ]} to={[0.72, 0.08, focusZ + 0.35]} radius={0.045} color="#85818a" />
        <Strut from={[0, 0.48, focusZ]} to={[0, 0.08, focusZ - 0.58]} radius={0.045} color="#85818a" />
      </group>
    );
  }

  const deskZ = mobile ? -1.08 : -2.74;
  const noteZ = mobile ? -2.72 : -5.42;
  return (
    <group>
      <group position={[0, 2.32, noteZ]}>
        <mesh position={[0, 0, -0.045]} castShadow><boxGeometry args={[1.44, 1.02, 0.075]} /><meshStandardMaterial color="#b9ad9d" metalness={0.12} roughness={0.5} /></mesh>
        <mesh position={[0, 0, 0.005]}><boxGeometry args={[1.32, 0.9, 0.022]} /><meshStandardMaterial color="#f5f1e8" roughness={0.7} /></mesh>
        <mesh position={[-0.42, 0.29, 0.025]}><boxGeometry args={[0.38, 0.035, 0.012]} /><meshBasicMaterial color="#625bd5" /></mesh>
        <mesh position={[0.43, 0.29, 0.03]}><sphereGeometry args={[0.065, 16, 12]} /><meshStandardMaterial color="#b1a38e" metalness={0.42} roughness={0.28} /></mesh>
        {[-0.02, -0.17, -0.32].map((y, line) => (
          <mesh key={`field-note-line-${line}`} position={[-0.02, y, 0.025]}><boxGeometry args={[line === 0 ? 0.88 : 0.76, 0.016, 0.01]} /><meshStandardMaterial color={line === 0 ? "#837b70" : "#c4bcae"} roughness={0.82} /></mesh>
        ))}
      </group>
      <mesh position={[0, 0.94, deskZ]} castShadow receiveShadow><boxGeometry args={[1.62, 0.14, 0.7]} /><meshStandardMaterial color="#cbbfae" roughness={0.48} /></mesh>
      {[-0.66, 0.66].map((x) => [-0.24, 0.24].map((offset) => (
        <mesh key={`desk-leg-${x}-${offset}`} position={[x, 0.48, deskZ + offset]} castShadow><boxGeometry args={[0.075, 0.84, 0.075]} /><meshStandardMaterial color="#7b7780" metalness={0.24} roughness={0.42} /></mesh>
      )))}
      <mesh position={[-0.24, 1.025, deskZ + 0.03]} rotation={[-0.035, 0, -0.06]}><boxGeometry args={[0.48, 0.018, 0.34]} /><meshStandardMaterial color="#f4f1e9" roughness={0.62} /></mesh>
      <mesh position={[0.48, 1.19, deskZ - 0.08]}><cylinderGeometry args={[0.06, 0.08, 0.16, 12]} /><meshStandardMaterial color="#7b7780" metalness={0.26} roughness={0.38} /></mesh>
      <mesh position={[0.48, 1.39, deskZ - 0.08]}><sphereGeometry args={[0.22, 20, 14]} /><meshStandardMaterial color="#ece9e1" emissive="#d8d4ec" emissiveIntensity={0.12} roughness={0.36} /></mesh>
      <mesh position={[0, 0.68, deskZ - 0.83]} castShadow><boxGeometry args={[0.7, 0.13, 0.6]} /><meshStandardMaterial color="#d2cec5" roughness={0.66} /></mesh>
      <mesh position={[0, 1.13, deskZ - 1.1]} castShadow><boxGeometry args={[0.7, 0.9, 0.12]} /><meshStandardMaterial color="#d2cec5" roughness={0.66} /></mesh>
      {[-0.27, 0.27].map((x) => <Strut key={`chair-leg-${x}`} from={[x, 0.62, deskZ - 0.83]} to={[x, 0.05, deskZ - 0.83]} radius={0.035} color="#89858d" />)}
    </group>
  );
}

function Room({ index, x, z, mobile, dark, onSelect, disabled, selected, quietMotion }: { index: number; x: number; z: number; mobile: boolean; dark: boolean; onSelect: (slug: string) => void; disabled: boolean; selected: boolean; quietMotion: boolean }) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const ribsRef = useRef<THREE.InstancedMesh>(null);
  const destination = destinations[index];
  const highlighted = hovered || selected;
  const roomDepth = mobile ? 2.92 : 5.62;
  const roomHeight = mobile ? 3.42 : 3.82;
  const roomCenterZ = -roomDepth / 2 + 0.025;
  const backZ = -roomDepth + 0.07;
  const frameColor = highlighted ? "#e9e0d2" : dark ? (index % 2 === 0 ? "#3b3c46" : "#34353e") : index % 2 === 0 ? "#d9cfbf" : "#d1c6b6";
  const roomWallColor = dark ? (index % 2 === 0 ? "#26272f" : "#22232b") : index % 2 === 0 ? "#e6ddd1" : "#dfd5c8";
  const showLeftWall = !mobile;
  const showRightWall = !mobile;
  const select = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (!disabled) onSelect(destination.slug);
  };
  const hoverOn = (event: ThreeEvent<PointerEvent>) => {
    if (event.nativeEvent.pointerType === "touch") return;
    setHovered(true);
    document.body.style.cursor = disabled ? "default" : "pointer";
  };
  const hoverOff = (event: ThreeEvent<PointerEvent>) => {
    if (event.nativeEvent.pointerType === "touch") return;
    setHovered(false);
    document.body.style.cursor = "default";
  };
  const frameMaterial = <meshPhysicalMaterial color={frameColor} emissive={highlighted ? "#625bd5" : "#24232b"} emissiveIntensity={selected ? 0.1 : hovered ? 0.055 : 0.003} roughness={0.5} metalness={0.04} clearcoat={0.22} clearcoatRoughness={0.34} />;

  const numberTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      context.clearRect(0, 0, 512, 128);
      context.fillStyle = dark ? "#a7a1ff" : "#514bb8";
      context.font = "600 42px Courier New, monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(`${destination.index}  ${destination.label.toUpperCase()}`, 256, 68, 485);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [destination.index, destination.label, dark]);

  useEffect(() => () => numberTexture.dispose(), [numberTexture]);

  const ribCount = mobile ? 3 : 5;
  useEffect(() => {
    if (!ribsRef.current) return;
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < ribCount; i += 1) {
      const ribZ = -0.56 - i * ((roomDepth - 1.1) / Math.max(1, ribCount - 1));
      matrix.setPosition(0, roomHeight - 0.12, ribZ);
      ribsRef.current.setMatrixAt(i, matrix);
    }
    ribsRef.current.instanceMatrix.needsUpdate = true;
  }, [ribCount, roomDepth, roomHeight]);

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    const targetScale = quietMotion ? 1 : selected ? 1.014 : hovered ? 1.006 : 1;
    const scale = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 8, Math.min(rawDelta, 0.05));
    groupRef.current.scale.setScalar(scale);
  });

  return (
    <group ref={groupRef} position={[x, 0, z]} onPointerOver={hoverOn} onPointerOut={hoverOff} onClick={select}>
      {/* A room, not a repeated doorway: stone floor, deep plaster walls, back panels, and a coffered ceiling. */}
      <mesh position={[0, -0.005, roomCenterZ]} receiveShadow>
        <boxGeometry args={[2.52, 0.1, roomDepth]} /><meshStandardMaterial color={dark ? (index % 2 === 0 ? "#1d1e26" : "#1a1b23") : index % 2 === 0 ? "#e9e0d3" : "#e2d8cb"} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.052, roomCenterZ + 0.06]}>
        <boxGeometry args={[2.34, 0.012, roomDepth - 0.25]} /><meshStandardMaterial color={dark ? "#2a2b34" : "#f0e9de"} roughness={0.74} />
      </mesh>
      {showLeftWall && <mesh position={[-1.22, roomHeight / 2, roomCenterZ]} castShadow receiveShadow>
        <boxGeometry args={[0.12, roomHeight, roomDepth - 0.06]} /><meshStandardMaterial color={roomWallColor} roughness={0.78} />
      </mesh>}
      {showRightWall && <mesh position={[1.22, roomHeight / 2, roomCenterZ]} castShadow receiveShadow>
        <boxGeometry args={[0.12, roomHeight, roomDepth - 0.06]} /><meshStandardMaterial color={roomWallColor} roughness={0.78} />
      </mesh>}
      {!mobile && <mesh position={[0, roomHeight / 2, backZ]} castShadow receiveShadow>
        <boxGeometry args={[2.56, roomHeight, 0.13]} /><meshStandardMaterial color={roomWallColor} roughness={0.76} />
      </mesh>}
      {!mobile && <mesh position={[0, roomHeight * 0.52, backZ + 0.075]}>
        <boxGeometry args={[1.92, roomHeight * 0.67, 0.025]} /><meshStandardMaterial color={dark ? "#2c2d36" : "#efe8dd"} roughness={0.64} />
      </mesh>}
      <instancedMesh ref={ribsRef} args={[undefined, undefined, ribCount]} castShadow>
        <boxGeometry args={[2.38, 0.1, 0.1]} />
        <meshStandardMaterial color={dark ? "#3a3b45" : "#c9bead"} roughness={0.6} metalness={0.06} />
      </instancedMesh>
      {!mobile && [-1.04, 1.04].map((xSide) => (
        <group key={`wall-molding-${xSide}`}>
          {[0.27, roomHeight - 0.3].map((y) => <mesh key={`molding-${xSide}-${y}`} position={[xSide, y, roomCenterZ]}><boxGeometry args={[0.018, 0.045, roomDepth - 0.3]} /><meshStandardMaterial color={dark ? "#41424c" : "#c5b9a8"} roughness={0.55} /></mesh>)}
        </group>
      ))}
      {!mobile && [0.1, roomHeight * 0.98].map((y, edge) => (
        <mesh key={`back-molding-${edge}`} position={[0, y, backZ + 0.09]}><boxGeometry args={[1.96, 0.035, 0.035]} /><meshStandardMaterial color={dark ? "#42434d" : "#cfc3b2"} roughness={0.54} /></mesh>
      ))}
      <mesh position={[0, 0.062, roomCenterZ]}>
        <boxGeometry args={[0.018, 0.012, roomDepth - 0.48]} /><meshBasicMaterial color="#625bd5" transparent opacity={selected ? 0.42 : hovered ? 0.27 : 0.11} />
      </mesh>
      {/* Clear display glazing gives each threshold a gallery-window feel without hiding its exhibit. */}
      <mesh position={[0, 1.86, 0.17]} renderOrder={2}>
        <boxGeometry args={[1.82, 2.86, 0.018]} />
        <meshPhysicalMaterial color={dark ? "#c8cbd3" : "#f3f2ed"} metalness={0.02} roughness={0.16} clearcoat={0.9} clearcoatRoughness={0.1} transparent opacity={dark ? 0.085 : 0.12} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.48, 1.84, 0.185]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[0.026, 2.56, 0.008]} /><meshBasicMaterial color="#fffdf8" transparent opacity={dark ? 0.13 : 0.28} depthWrite={false} />
      </mesh>
      <mesh position={[0, 3.36, -0.32]}>
        <boxGeometry args={[1.42, 0.025, 0.035]} /><meshBasicMaterial color={dark ? "#cbc8e7" : "#fff0da"} transparent opacity={dark ? 0.38 : 0.82} />
      </mesh>
      <RoomArtwork index={index} mobile={mobile} />

      {/* Slim fluted piers, stepped capitals and a shared lintel turn each opening into a gallery bay. */}
      <mesh position={[-1.04, 1.82, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.26, 3.64, 0.56]} />{frameMaterial}
      </mesh>
      <mesh position={[1.04, 1.82, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.26, 3.64, 0.56]} />{frameMaterial}
      </mesh>
      <mesh position={[-1.04, 0.18, 0.04]} castShadow><boxGeometry args={[0.42, 0.36, 0.7]} /><meshStandardMaterial color={dark ? "#2f3039" : "#c2b7a7"} roughness={0.62} /></mesh>
      <mesh position={[1.04, 0.18, 0.04]} castShadow><boxGeometry args={[0.42, 0.36, 0.7]} /><meshStandardMaterial color={dark ? "#2f3039" : "#c2b7a7"} roughness={0.62} /></mesh>
      {[-1.04, 1.04].map((column) => (
        <group key={`pier-detail-${column}`}>
          {[-0.065, 0.065].map((offset, groove) => <mesh key={`flute-${groove}`} position={[column + offset, 1.82, 0.311]}><boxGeometry args={[0.018, 2.72, 0.018]} /><meshStandardMaterial color={dark ? "#494a54" : groove === 0 ? "#c7bbaa" : "#eee7dc"} roughness={0.58} /></mesh>)}
          <mesh position={[column, 0.39, 0.075]}><boxGeometry args={[0.36, 0.055, 0.72]} /><meshStandardMaterial color={dark ? "#41424b" : "#d8cebf"} roughness={0.5} /></mesh>
          <mesh position={[column, 3.53, 0.075]}><boxGeometry args={[0.36, 0.12, 0.7]} /><meshStandardMaterial color={dark ? "#41424b" : "#e7dfd2"} roughness={0.48} /></mesh>
        </group>
      ))}
      <mesh position={[0, 3.74, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[mobile ? 2.52 : 2.6, 0.34, 0.65]} />{frameMaterial}
      </mesh>
      <mesh position={[0, 3.94, 0.02]} castShadow><boxGeometry args={[mobile ? 2.52 : 2.6, 0.08, 0.72]} /><meshStandardMaterial color={dark ? "#2b2c35" : "#ebe4d8"} roughness={0.5} /></mesh>
      <mesh position={[-0.9, 1.83, 0.305]}><boxGeometry args={[0.018, 2.8, 0.016]} /><meshBasicMaterial color="#625bd5" transparent opacity={selected ? 0.84 : hovered ? 0.5 : 0.18} /></mesh>
      <mesh position={[0.9, 1.83, 0.305]}><boxGeometry args={[0.018, 2.8, 0.016]} /><meshBasicMaterial color="#625bd5" transparent opacity={selected ? 0.84 : hovered ? 0.5 : 0.18} /></mesh>
      <mesh position={[0, 3.51, 0.35]}><boxGeometry args={[1.78, 0.018, 0.016]} /><meshBasicMaterial color="#625bd5" transparent opacity={selected ? 0.76 : hovered ? 0.42 : 0.16} /></mesh>
      <mesh position={[0, 0.08, 0.52]} receiveShadow><boxGeometry args={[2.38, 0.16, 1.12]} /><meshStandardMaterial color={dark ? "#33343d" : "#c0b6a8"} roughness={0.62} metalness={0.04} /></mesh>
      <mesh position={[0, 0.18, 0.93]}><boxGeometry args={[0.72, 0.018, 0.018]} /><meshBasicMaterial color={highlighted ? "#625bd5" : "#77747d"} /></mesh>
      <mesh position={[0, 3.74, 0.36]}>
        <planeGeometry args={[1.68, 0.42]} />
        <meshBasicMaterial map={numberTexture} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      {highlighted && <pointLight position={[0, 2.1, 0.9]} color="#746ee2" intensity={selected ? 0.48 : 0.22} distance={3.2} decay={2} />}
    </group>
  );
}

function Canopy({ mobile, dark, storyProgress }: { mobile: boolean; dark: boolean; storyProgress: MutableRefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const canopyDepth = mobile ? 11.2 : 3.9;
  const canopyZ = mobile ? -7.3 : -2.5;
  const ribDepth = mobile ? 10.4 : 3.45;
  useFrame(() => {
    if (!group.current) return;
    const reveal = smooth01(clamp01((storyProgress.current - 0.025) / 0.19));
    group.current.position.y = reveal * (mobile ? 5.5 : 6.4);
  });
  return (
    <group ref={group}>
      <mesh position={[0, 4.42, canopyZ]} castShadow receiveShadow>
        <boxGeometry args={[mobile ? 6.2 : 17.8, 0.18, canopyDepth]} />
        <meshStandardMaterial color={dark ? "#24252d" : "#ddd3c4"} roughness={0.66} metalness={0.06} />
      </mesh>
      <mesh position={[0, 4.29, canopyZ]} castShadow>
        <boxGeometry args={[mobile ? 6.34 : 18.05, 0.075, canopyDepth + 0.15]} />
        <meshStandardMaterial color={dark ? "#30313a" : "#ece4d7"} roughness={0.48} metalness={0.04} />
      </mesh>
      <mesh position={[0, 4.235, canopyZ]}>
        <boxGeometry args={[mobile ? 6.05 : 17.65, 0.018, canopyDepth - 0.2]} />
        <meshBasicMaterial color={dark ? "#625bd5" : "#fff0d8"} transparent opacity={dark ? 0.26 : 0.72} />
      </mesh>
      {Array.from({ length: mobile ? 7 : 15 }, (_, i) => (
        <mesh key={`canopy-rib-${i}`} position={[mobile ? -2.8 + i * 0.93 : -8.4 + i * 1.2, 4.31, canopyZ]} castShadow>
          <boxGeometry args={[0.038, 0.12, ribDepth]} />
          <meshStandardMaterial color={dark ? "#35363f" : "#b7aa96"} roughness={0.46} metalness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

function LightDrift({ base, quietMotion }: { base: number; quietMotion: boolean }) {
  const lightRef = useRef<THREE.SpotLight>(null);
  useFrame((state) => {
    if (!lightRef.current) return;
    lightRef.current.intensity = quietMotion ? base : base + Math.sin(state.clock.elapsedTime * 0.35) * base * 0.08;
  });
  return <spotLight ref={lightRef} position={[0, 8, -2]} angle={0.8} penumbra={0.76} intensity={base} distance={22} color="#fff0dc" />;
}

function Motes({ quietMotion }: { quietMotion: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const values = new Float32Array(180);
    for (let i = 0; i < values.length; i += 3) {
      values[i] = (Math.random() - 0.5) * 18;
      values[i + 1] = Math.random() * 6 + 0.4;
      values[i + 2] = (Math.random() - 0.5) * 12 - 3;
    }
    return values;
  }, []);
  useFrame((state, delta) => {
    if (!pointsRef.current || quietMotion) return;
    pointsRef.current.rotation.y += delta * 0.012;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.12;
  });
  return (
    <points ref={pointsRef}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial color="#8a84e8" size={0.045} sizeAttenuation transparent opacity={0.4} depthWrite={false} />
    </points>
  );
}

function RouteTrace({ mobile, storyProgress }: { mobile: boolean; storyProgress: MutableRefObject<number> }) {
  const curve = useMemo(() => {
    const points = (mobile ? mobilePortals : portalX.map((x) => [x, portalZ] as [number, number]))
      .map(([x, z]) => new THREE.Vector3(x, 0.045, z));
    return new THREE.CatmullRomCurve3(points, false, "centripetal", 0.2);
  }, [mobile]);
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, 240, 0.025, 6, false), [curve]);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uProgress: { value: 0 } },
    vertexShader: `
      varying float vPath;
      void main() {
        vPath = uv.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uProgress;
      varying float vPath;
      void main() {
        float line = 1.0 - smoothstep(uProgress - 0.008, uProgress + 0.008, vPath);
        float head = 1.0 - smoothstep(0.0, 0.026, abs(vPath - uProgress));
        float alpha = line * (0.34 + 0.62 * head);
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(vec3(0.31, 0.29, 0.72), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }), []);
  useFrame(() => {
    material.uniforms.uProgress.value = clamp01((storyProgress.current - 0.1) / 0.8);
  });
  return <mesh geometry={geometry} material={material} renderOrder={4} />;
}

function Architecture({ phase, destinationSlug, quietMotion, theme, storyProgress, onSelect, onArrive }: Props) {
  const viewport = useThree((state) => state.size);
  const mobile = viewport.width <= 760;
  const compactPhone = viewport.width <= 360;
  const dark = theme === "dark";
  const portalLayout = mobile ? mobilePortals : portalX.map((x) => [x, portalZ] as [number, number]);
  const guideRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (guideRef.current) guideRef.current.visible = !mobile || storyProgress.current < 0.1;
  });
  return (
    <>
      <color attach="background" args={[dark ? "#0f1015" : "#f4f0e8"]} />
      <fog attach="fog" args={[dark ? "#0f1015" : "#f4f0e8", 20, 39]} />
      <ambientLight intensity={dark ? 0.42 : 0.82} />
      <hemisphereLight args={["#fffaf3", dark ? "#33343d" : "#b9aa95", dark ? 0.55 : 0.96]} />
      <directionalLight position={[-5, 9, 7]} intensity={dark ? 0.8 : 1.5} color={dark ? "#cfd2ff" : "#fff8ed"} />
      <LightDrift base={dark ? 6.4 : 5.2} quietMotion={quietMotion} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -2]} receiveShadow>
        <planeGeometry args={[34, 34]} />
        <meshStandardMaterial color={dark ? "#1a1b22" : "#ebe4d8"} roughness={0.78} metalness={0.04} />
      </mesh>
      {/* Fine inlaid floor seams provide scale and a quiet route through the installation. */}
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={`floor-seam-${i}`} position={[-15 + i * 2.5, 0.006, -3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.012, 28]} /><meshBasicMaterial color={dark ? "#2a2b34" : "#d6cec2"} />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`cross-seam-${i}`} position={[0, 0.007, 6 - i * 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[32, 0.012]} /><meshBasicMaterial color={dark ? "#2a2b34" : "#d6cec2"} />
        </mesh>
      ))}
      {/* The canopy rises once with the visitor's scroll to reveal the connected thresholds. */}
      <Canopy mobile={mobile} dark={dark} storyProgress={storyProgress} />
      <Motes quietMotion={quietMotion} />
      <mesh position={[0, 2.8, mobile ? -16.7 : -8.3]} receiveShadow>
        <boxGeometry args={[mobile ? 6.4 : 18, 5.6, 0.3]} /><meshStandardMaterial color={dark ? "#1c1d25" : "#e7dfd2"} roughness={0.78} metalness={0.04} />
      </mesh>
      {Array.from({ length: mobile ? 5 : 12 }, (_, i) => (
        <mesh key={`back-fin-${i}`} position={[mobile ? -2.4 + i * 1.2 : -8 + i * 1.45, 2.75, mobile ? -16.5 : -8.1]}>
          <boxGeometry args={[0.026, 4.7, 0.05]} /><meshStandardMaterial color={dark ? "#33343d" : "#c2b7a7"} roughness={0.6} metalness={0.14} />
        </mesh>
      ))}
      {/* The six rooms now carry the visual story; keep the atrium sightline open between them. */}
      {/* JXIA stands in the foreground beside the Contact threshold, clear of the room facades. */}
      {!destinationSlug && (
        <group
          ref={guideRef}
          position={mobile ? [1.35, compactPhone ? 0.1 : 0.92, 1.0] : [4.2, 0.92, 1.0]}
          scale={mobile ? 0.95 : 1.15}
        >
          <Suspense fallback={null}>
            <JXIACharacter
              compact={mobile}
              onPointerOver={(event) => {
                event.stopPropagation();
                if (event.nativeEvent.pointerType === "touch") return;
                document.body.style.cursor = "pointer";
                const store = useJXIAStore.getState();
                if (store.state === "IDLE" || store.state === "SLEEPING") store.transition("CURIOUS", { force: true });
              }}
              onPointerOut={(event) => {
                event.stopPropagation();
                if (event.nativeEvent.pointerType === "touch") return;
                document.body.style.cursor = "default";
                const store = useJXIAStore.getState();
                if (store.state === "CURIOUS") store.transition("IDLE", { force: true });
              }}
              onClick={(event) => {
                event.stopPropagation();
                useJXIAStore.getState().transition("GREETING", { force: true });
              }}
            />
          </Suspense>
        </group>
      )}
      {mobile && !destinationSlug && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.35, 0.012, 1.0]}>
          <circleGeometry args={[0.55, 32]} />
          <meshBasicMaterial color="#2b2a33" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}
      {destinations.map((destination, index) => (
        <Room key={destination.slug} index={index} x={portalLayout[index][0]} z={portalLayout[index][1]} mobile={mobile} dark={dark} onSelect={onSelect} disabled={phase !== "idle"} selected={destinationSlug === destination.slug} quietMotion={quietMotion} />
      ))}
      <RouteTrace mobile={mobile} storyProgress={storyProgress} />
      <CameraJourney phase={phase} destinationSlug={destinationSlug} quietMotion={quietMotion} storyProgress={storyProgress} onArrive={onArrive} />
    </>
  );
}

function CameraJourney({ phase, destinationSlug, quietMotion, storyProgress, onArrive }: Pick<Props, "phase" | "destinationSlug" | "quietMotion" | "storyProgress" | "onArrive">) {
  const { camera } = useThree();
  const viewport = useThree((state) => state.size);
  const pointer = useThree((state) => state.pointer);
  const mobile = viewport.width <= 760;
  const startPose = useMemo(() => mobile
    ? { position: [0, 9, 11] as const, look: [0, 1.1, -6] as const }
    : { position: [-2.2, 8.4, 15] as const, look: [-2.2, 1.8, -3.4] as const }, [mobile]);
  const poses = useMemo(() => (mobile ? mobilePortals : portalX.map((x) => [x, portalZ] as [number, number])).map(([x, z]) => ({
    position: [x, mobile ? 2.55 : 2.05, mobile ? z + 0.65 : 3.5] as const,
    look: [x, mobile ? 1.65 : 1.68, mobile ? z - 1.8 : -7.2] as const,
  })), [mobile]);
  const startPosition = useRef(new THREE.Vector3());
  const endPosition = useRef(new THREE.Vector3());
  const startLook = useRef(new THREE.Vector3());
  const endLook = useRef(new THREE.Vector3());
  const smoothPosition = useRef(new THREE.Vector3(...startPose.position));
  const smoothLook = useRef(new THREE.Vector3(...startPose.look));
  const lastScrollPosition = useRef(new THREE.Vector3(...startPose.position));
  const lastScrollLook = useRef(new THREE.Vector3(...startPose.look));
  const targetPosition = useRef(new THREE.Vector3(...startPose.position));
  const targetLook = useRef(new THREE.Vector3(...startPose.look));
  const elapsed = useRef(1.85);
  const arrived = useRef(false);
  const priorPhase = useRef<JourneyPhase>("idle");
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;

  useEffect(() => {
    if ((phase !== "forward" && phase !== "reverse") || phase === priorPhase.current) return;
    priorPhase.current = phase;
    elapsed.current = 0;
    arrived.current = false;
    startPosition.current.copy(camera.position);
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    startLook.current.copy(camera.position).add(direction.multiplyScalar(5));
    if (phase === "reverse") {
      endPosition.current.copy(lastScrollPosition.current);
      endLook.current.copy(lastScrollLook.current);
    } else {
      const index = destinations.findIndex((item) => item.slug === destinationSlug);
      const [x, z] = mobile ? mobilePortals[Math.max(0, index)] : [portalX[Math.max(0, index)], portalZ];
      endPosition.current.set(x, mobile ? 2.05 : 1.85, mobile ? z + 0.65 : 0.75);
      endLook.current.set(x, mobile ? 1.62 : 1.72, mobile ? z - 1.72 : -7.2);
    }
  }, [camera, destinationSlug, mobile, phase, startPose]);

  useEffect(() => {
    if (phase === "idle") {
      priorPhase.current = "idle";
      camera.position.copy(lastScrollPosition.current);
      camera.lookAt(lastScrollLook.current);
      smoothPosition.current.copy(lastScrollPosition.current);
      smoothLook.current.copy(lastScrollLook.current);
    }
  }, [camera, phase, quietMotion]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if ((phase === "forward" || phase === "reverse") && elapsed.current < 1.85) {
      elapsed.current = Math.min(1.85, elapsed.current + delta);
      const t = elapsed.current / 1.85;
      const eased = t * t * t * (t * (t * 6 - 15) + 10);
      const arc = Math.sin(Math.PI * t);
      camera.position.lerpVectors(startPosition.current, endPosition.current, eased);
      const direction = Math.sign(endPosition.current.x - startPosition.current.x) || (phase === "forward" ? 1 : -1);
      camera.position.x += direction * arc * (mobile ? 0.12 : 0.24);
      camera.position.y += arc * 0.14;
      camera.position.z -= arc * 0.34;
      const look = startLook.current.clone().lerp(endLook.current, eased);
      look.y += arc * 0.08;
      camera.lookAt(look);
      if (t >= 1 && !arrived.current) {
        arrived.current = true;
        arriveRef.current(phase);
      }
      return;
    }

    if (phase === "idle") {
      const p = storyProgress.current;
      let index: number;
      let fraction: number;
      if (mobile) {
        const route = clamp01((p - 0.12) / 0.77) * poses.length;
        const chapter = Math.min(poses.length - 1, Math.floor(route));
        index = Math.min(poses.length - 2, chapter);
        fraction = chapter >= poses.length - 1 ? 1 : smooth01(clamp01((route - chapter - 0.74) / 0.26));
      } else {
        const path = clamp01((p - 0.16) / 0.74) * (poses.length - 1);
        index = Math.min(poses.length - 2, Math.floor(path));
        fraction = smooth01(path - index);
      }
      const a = poses[index];
      const b = poses[Math.min(index + 1, poses.length - 1)];
      const entry = smooth01(clamp01(p / 0.17));
      const pointerEase = !quietMotion && !mobile && p < 0.04 ? 1 : 0;
      targetPosition.current.set(
        startPose.position[0] + (a.position[0] + (b.position[0] - a.position[0]) * fraction - startPose.position[0]) * entry + pointer.x * 0.08 * pointerEase,
        startPose.position[1] + (a.position[1] + (b.position[1] - a.position[1]) * fraction - startPose.position[1]) * entry + pointer.y * 0.035 * pointerEase,
        startPose.position[2] + (a.position[2] + (b.position[2] - a.position[2]) * fraction - startPose.position[2]) * entry,
      );
      targetLook.current.set(
        startPose.look[0] + (a.look[0] + (b.look[0] - a.look[0]) * fraction - startPose.look[0]) * entry + pointer.x * 0.05 * pointerEase,
        startPose.look[1] + (a.look[1] + (b.look[1] - a.look[1]) * fraction - startPose.look[1]) * entry + pointer.y * 0.02 * pointerEase,
        startPose.look[2] + (a.look[2] + (b.look[2] - a.look[2]) * fraction - startPose.look[2]) * entry,
      );
      lastScrollPosition.current.copy(targetPosition.current);
      lastScrollLook.current.copy(targetLook.current);
      const settle = 1 - Math.exp(-7 * delta);
      smoothPosition.current.lerp(targetPosition.current, settle);
      smoothLook.current.lerp(targetLook.current, settle);
      camera.position.copy(smoothPosition.current);
      camera.lookAt(smoothLook.current);
    }
  });
  return null;
}

function AdaptiveQuality({ max, min = 1 }: { max: number; min?: number }) {
  const gl = useThree((state) => state.gl);
  const frames = useRef(0);
  const elapsed = useRef(0);
  const dpr = useRef(max);
  useFrame((_, delta) => {
    frames.current += 1;
    elapsed.current += delta;
    if (elapsed.current < 2) return;
    const fps = frames.current / elapsed.current;
    if (fps < 40 && dpr.current > min) {
      dpr.current = Math.max(min, dpr.current - 0.25);
      gl.setPixelRatio(dpr.current);
    } else if (fps > 55 && dpr.current < max) {
      dpr.current = Math.min(max, dpr.current + 0.25);
      gl.setPixelRatio(dpr.current);
    }
    frames.current = 0;
    elapsed.current = 0;
  });
  return null;
}

function FirstFrame({ onReady }: { onReady: () => void }) {
  const sent = useRef(false);
  useFrame(() => {
    if (sent.current) return;
    sent.current = true;
    onReady();
  });
  return null;
}

export function SpatialWorld(props: Props) {
  const [compact, setCompact] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [shouldRender, setShouldRender] = useState(true);
  const canvasElement = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const updateCompact = () => setCompact(window.innerWidth <= 760);
    updateCompact();
    window.addEventListener("resize", updateCompact, { passive: true });
    return () => window.removeEventListener("resize", updateCompact);
  }, []);

  useEffect(() => {
    const canvas = canvasElement.current;
    if (!canvas) return;
    const contextLost = (event: Event) => {
      event.preventDefault();
      props.onFailure();
    };
    canvas.addEventListener("webglcontextlost", contextLost);
    return () => canvas.removeEventListener("webglcontextlost", contextLost);
  }, [canvasReady, props.onFailure]);

  useEffect(() => {
    const canvas = canvasElement.current;
    if (!canvas) return;
    let inView = true;
    const update = () => setShouldRender(inView && document.visibilityState === "visible");
    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          update();
        }, { rootMargin: "96px" });
    observer?.observe(canvas);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [canvasReady]);

  useEffect(() => {
    const setPointer = useJXIAStore.getState().setPointer;
    const trackPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      setPointer((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2);
    };
    const resetPointer = () => setPointer(0, 0);
    window.addEventListener("pointermove", trackPointer, { passive: true });
    window.addEventListener("blur", resetPointer);
    return () => {
      window.removeEventListener("pointermove", trackPointer);
      window.removeEventListener("blur", resetPointer);
      resetPointer();
      document.body.style.cursor = "default";
    };
  }, []);
  return (
    <Canvas
      dpr={compact ? [1, 1.2] : [1, 1.5]}
      frameloop={shouldRender || props.phase === "forward" || props.phase === "reverse" ? "always" : "never"}
      camera={{ position: [0, 8.4, 15], fov: compact ? 70 : 36, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "low-power", alpha: false }}
      shadows={!compact}
      aria-hidden="true"
      onCreated={({ gl }) => {
        canvasElement.current = gl.domElement;
        setCanvasReady(true);
      }}
    >
      <Architecture {...props} />
      <FirstFrame onReady={props.onReady} />
      <AdaptiveQuality max={compact ? 1.2 : 1.5} />
    </Canvas>
  );
}
