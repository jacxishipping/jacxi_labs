"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { destinations } from "@/data/destinations";

const portalX = [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5];
const portalZ = -2.1;
const mobilePortals: [number, number][] = [
  [-1.28, -2.3], [1.28, -2.3], [-1.28, -5.9], [1.28, -5.9], [-1.28, -9.5], [1.28, -9.5],
];

type JourneyPhase = "idle" | "forward" | "reverse" | "arrived";
type Props = {
  phase: JourneyPhase;
  destinationSlug: string | null;
  onSelect: (slug: string) => void;
  onArrive: (phase: JourneyPhase) => void;
};

function Portal({ index, x, z, onSelect, disabled }: { index: number; x: number; z: number; onSelect: (slug: string) => void; disabled: boolean }) {
  const [hovered, setHovered] = useState(false);
  const destination = destinations[index];
  const material = hovered
    ? { color: "#454956", emissive: "#29264a" }
    : { color: index % 2 === 0 ? "#282b34" : "#343741", emissive: "#090a0d" };
  const select = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (!disabled) onSelect(destination.slug);
  };
  const hoverOn = () => {
    setHovered(true);
    document.body.style.cursor = disabled ? "default" : "pointer";
  };
  const hoverOff = () => {
    setHovered(false);
    document.body.style.cursor = "default";
  };
  const columnMaterial = <meshStandardMaterial {...material} roughness={0.56} metalness={0.46} />;

  return (
    <group position={[x, 0, z]} onPointerOver={hoverOn} onPointerOut={hoverOff} onClick={select}>
      {/* A real threshold, not a floating panel: paired uprights, a lintel, and a deep stone sill. */}
      <mesh position={[-0.83, 1.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28 + (index % 3) * 0.08, 3.44, 0.52]} />{columnMaterial}
      </mesh>
      <mesh position={[0.83, 1.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.25 + ((index + 1) % 3) * 0.07, 3.44, 0.52]} />{columnMaterial}
      </mesh>
      <mesh position={[0, 3.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0 + (index % 2) * 0.3, 0.34 + (index % 3) * 0.08, 0.74]} />{columnMaterial}
      </mesh>
      <mesh position={[0, 0.08, 0.18]} receiveShadow>
        <boxGeometry args={[2.38, 0.16, 2.15]} />
        <meshStandardMaterial color="#1e2027" roughness={0.62} metalness={0.24} />
      </mesh>
      {/* Each threshold carries one measured architectural variation. */}
      {index === 0 && <mesh position={[-0.53, 2.05, 0.29]} castShadow><boxGeometry args={[0.035, 2.65, 0.035]} /><meshStandardMaterial color="#777b86" metalness={0.72} roughness={0.35} /></mesh>}
      {index === 1 && <mesh position={[0, 2.2, -0.35]} castShadow><boxGeometry args={[1.12, 2.52, 0.11]} /><meshStandardMaterial color="#1b1d23" roughness={0.7} /></mesh>}
      {index === 2 && <mesh position={[-0.25, 3.92, 0]} castShadow><boxGeometry args={[1.0, 0.11, 0.56]} /><meshStandardMaterial color="#555966" metalness={0.5} roughness={0.42} /></mesh>}
      {index === 3 && <mesh position={[0.35, 1.75, 0.34]} castShadow><boxGeometry args={[0.035, 2.6, 0.035]} /><meshStandardMaterial color="#777b86" metalness={0.72} roughness={0.35} /></mesh>}
      {index === 4 && <mesh position={[0, 0.32, -0.1]} castShadow><boxGeometry args={[1.25, 0.12, 0.44]} /><meshStandardMaterial color="#555966" metalness={0.5} roughness={0.42} /></mesh>}
      {index === 5 && <mesh position={[0.06, 2.22, -0.38]} castShadow><boxGeometry args={[1.15, 2.44, 0.12]} /><meshStandardMaterial color="#1b1d23" roughness={0.7} /></mesh>}
      <mesh position={[0, 0.205, 0.88]}>
        <boxGeometry args={[0.7, 0.018, 0.018]} />
        <meshBasicMaterial color={hovered ? "#8982ff" : "#575b66"} />
      </mesh>
    </group>
  );
}

function Architecture({ phase, destinationSlug, onSelect, onArrive }: Props) {
  const viewport = useThree((state) => state.size);
  const mobile = viewport.width <= 760;
  const portalLayout = mobile ? mobilePortals : portalX.map((x) => [x, portalZ] as [number, number]);
  return (
    <>
      <color attach="background" args={["#090a0d"]} />
      <fog attach="fog" args={["#090a0d", 20, 39]} />
      <ambientLight intensity={0.72} />
      <hemisphereLight args={["#d7d9e4", "#16171b", 1.2]} />
      <directionalLight position={[-5, 9, 7]} intensity={2.4} color="#e5e3dc" />
      <spotLight position={[0, 8, -2]} angle={0.8} penumbra={0.76} intensity={36} distance={24} color="#a9a5c5" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -2]} receiveShadow>
        <planeGeometry args={[34, 34]} />
        <meshStandardMaterial color="#111217" roughness={0.48} metalness={0.42} />
      </mesh>
      {/* Fine inlaid floor seams provide scale and a quiet route through the installation. */}
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={`floor-seam-${i}`} position={[-15 + i * 2.5, 0.006, -3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.012, 28]} /><meshBasicMaterial color="#262832" />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`cross-seam-${i}`} position={[0, 0.007, 6 - i * 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[32, 0.012]} /><meshBasicMaterial color="#22242c" />
        </mesh>
      ))}
      {/* Continuous canopy and rear spine bind the six thresholds into one building. */}
      <mesh position={[0, 4.42, mobile ? -7.3 : -3.6]} castShadow receiveShadow>
        <boxGeometry args={[mobile ? 6.2 : 17.8, 0.18, mobile ? 13.4 : 7.2]} /><meshStandardMaterial color="#17191f" roughness={0.58} metalness={0.32} />
      </mesh>
      <mesh position={[0, 2.8, mobile ? -16.7 : -8.3]} receiveShadow>
        <boxGeometry args={[mobile ? 6.4 : 18, 5.6, 0.3]} /><meshStandardMaterial color="#121319" roughness={0.7} metalness={0.22} />
      </mesh>
      {Array.from({ length: mobile ? 5 : 12 }, (_, i) => (
        <mesh key={`back-fin-${i}`} position={[mobile ? -2.4 + i * 1.2 : -8 + i * 1.45, 2.75, mobile ? -16.5 : -8.1]}>
          <boxGeometry args={[0.026, 4.7, 0.05]} /><meshStandardMaterial color="#30323a" roughness={0.6} metalness={0.4} />
        </mesh>
      ))}
      {Array.from({ length: mobile ? 7 : 15 }, (_, i) => (
        <mesh key={`canopy-rib-${i}`} position={[mobile ? -2.8 + i * 0.93 : -8.4 + i * 1.2, 4.31, mobile ? -7.3 : -3.6]} castShadow>
          <boxGeometry args={[0.038, 0.12, mobile ? 12.5 : 6.55]} /><meshStandardMaterial color="#4b4e58" roughness={0.46} metalness={0.58} />
        </mesh>
      ))}
      {/* Central basalt monolith: a quiet anchor behind the doorways, not a glowing orb. */}
      <group position={[0, 0, -5.65]}>
        <mesh position={[0, 1.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 3.12, 0.48]} /><meshStandardMaterial color="#242731" roughness={0.34} metalness={0.5} />
        </mesh>
        <mesh position={[0, 3.25, 0.02]}>
          <boxGeometry args={[0.035, 0.035, 0.52]} /><meshBasicMaterial color="#747987" />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[1.48, 0.24, 0.86]} /><meshStandardMaterial color="#3a3d46" roughness={0.48} metalness={0.55} />
        </mesh>
      </group>
      {destinations.map((destination, index) => (
        <Portal key={destination.slug} index={index} x={portalLayout[index][0]} z={portalLayout[index][1]} onSelect={onSelect} disabled={phase !== "idle"} />
      ))}
      <CameraJourney phase={phase} destinationSlug={destinationSlug} onArrive={onArrive} />
    </>
  );
}

function CameraJourney({ phase, destinationSlug, onArrive }: Pick<Props, "phase" | "destinationSlug" | "onArrive">) {
  const { camera } = useThree();
  const viewport = useThree((state) => state.size);
  const mobile = viewport.width <= 760;
  const startPosition = useRef(new THREE.Vector3());
  const endPosition = useRef(new THREE.Vector3());
  const startLook = useRef(new THREE.Vector3());
  const endLook = useRef(new THREE.Vector3());
  const elapsed = useRef(1.6);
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
      endPosition.current.set(0, 2.65, 13);
      endLook.current.set(0, 1.48, -1.8);
    } else {
      const index = destinations.findIndex((item) => item.slug === destinationSlug);
      const [x, z] = mobile ? mobilePortals[Math.max(0, index)] : [portalX[Math.max(0, index)], portalZ];
      endPosition.current.set(x, 1.58, mobile ? z - 3.8 : -5.65);
      endLook.current.set(x, 1.58, mobile ? z - 8.4 : -10);
    }
  }, [camera, destinationSlug, mobile, phase]);

  useEffect(() => {
    if (phase === "idle") {
      priorPhase.current = "idle";
      camera.position.set(0, 2.65, 13);
      camera.lookAt(0, 1.48, -1.8);
    }
  }, [camera, phase]);

  useFrame((_, delta) => {
    if ((phase !== "forward" && phase !== "reverse") || elapsed.current >= 1.6) return;
    elapsed.current = Math.min(1.6, elapsed.current + Math.min(delta, 0.05));
    const t = elapsed.current / 1.6;
    // Smoothstep gives the journey a measured acceleration and settling, while
    // camera position travels continuously through the selected threshold.
    const eased = t * t * (3 - 2 * t);
    camera.position.lerpVectors(startPosition.current, endPosition.current, eased);
    const look = startLook.current.clone().lerp(endLook.current, eased);
    camera.lookAt(look);
    if (t >= 1 && !arrived.current) {
      arrived.current = true;
      arriveRef.current(phase);
    }
  });
  return null;
}

export function SpatialWorld(props: Props) {
  const compact = typeof window !== "undefined" && window.innerWidth <= 760;
  return (
    <Canvas
      dpr={compact ? [1, 1.2] : [1, 1.65]}
      camera={{ position: [0, 2.65, 13], fov: 36, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      shadows={!compact}
      aria-hidden="true"
    >
      <Architecture {...props} />
    </Canvas>
  );
}
