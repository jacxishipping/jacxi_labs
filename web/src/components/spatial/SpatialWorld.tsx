"use client";

import { Suspense, useEffect, useRef, useState } from "react";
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

type JourneyPhase = "idle" | "forward" | "reverse" | "arrived";
type Props = {
  phase: JourneyPhase;
  destinationSlug: string | null;
  quietMotion: boolean;
  onSelect: (slug: string) => void;
  onArrive: (phase: JourneyPhase) => void;
};

function Portal({ index, x, z, onSelect, disabled, selected, quietMotion }: { index: number; x: number; z: number; onSelect: (slug: string) => void; disabled: boolean; selected: boolean; quietMotion: boolean }) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const destination = destinations[index];
  const highlighted = hovered || selected;
  const material = highlighted
    ? { color: "#e1def6", emissive: "#6862c7" }
    : { color: index % 2 === 0 ? "#c9c5bc" : "#b9b5ac", emissive: "#24232b" };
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
  const columnMaterial = <meshStandardMaterial {...material} emissiveIntensity={selected ? 0.2 : hovered ? 0.12 : 0.015} roughness={0.72} metalness={0.16} />;

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    const targetScale = quietMotion ? 1 : selected ? 1.014 : hovered ? 1.006 : 1;
    const scale = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 8, Math.min(rawDelta, 0.05));
    groupRef.current.scale.setScalar(scale);
  });

  return (
    <group ref={groupRef} position={[x, 0, z]} onPointerOver={hoverOn} onPointerOut={hoverOff} onClick={select}>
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
        <meshStandardMaterial color="#a6a299" roughness={0.7} metalness={0.12} />
      </mesh>
      {/* Each threshold carries one measured architectural variation. */}
      {index === 0 && <mesh position={[-0.53, 2.05, 0.29]} castShadow><boxGeometry args={[0.035, 2.65, 0.035]} /><meshStandardMaterial color="#74717d" metalness={0.38} roughness={0.42} /></mesh>}
      {index === 1 && <mesh position={[0, 2.2, -0.35]} castShadow><boxGeometry args={[1.12, 2.52, 0.11]} /><meshStandardMaterial color="#e5e2da" roughness={0.76} /></mesh>}
      {index === 2 && <mesh position={[-0.25, 3.92, 0]} castShadow><boxGeometry args={[1.0, 0.11, 0.56]} /><meshStandardMaterial color="#777480" metalness={0.28} roughness={0.5} /></mesh>}
      {index === 3 && <mesh position={[0.35, 1.75, 0.34]} castShadow><boxGeometry args={[0.035, 2.6, 0.035]} /><meshStandardMaterial color="#74717d" metalness={0.38} roughness={0.42} /></mesh>}
      {index === 4 && <mesh position={[0, 0.32, -0.1]} castShadow><boxGeometry args={[1.25, 0.12, 0.44]} /><meshStandardMaterial color="#777480" metalness={0.28} roughness={0.5} /></mesh>}
      {index === 5 && <mesh position={[0.06, 2.22, -0.38]} castShadow><boxGeometry args={[1.15, 2.44, 0.12]} /><meshStandardMaterial color="#e5e2da" roughness={0.76} /></mesh>}
      <mesh position={[-0.66, 1.76, 0.267]}><boxGeometry args={[0.018, 2.66, 0.014]} /><meshBasicMaterial color="#625bd5" transparent opacity={selected ? 0.88 : hovered ? 0.5 : 0.12} /></mesh>
      <mesh position={[0.66, 1.76, 0.267]}><boxGeometry args={[0.018, 2.66, 0.014]} /><meshBasicMaterial color="#625bd5" transparent opacity={selected ? 0.88 : hovered ? 0.5 : 0.12} /></mesh>
      <mesh position={[0, 3.28, 0.377]}><boxGeometry args={[1.25, 0.018, 0.014]} /><meshBasicMaterial color="#625bd5" transparent opacity={selected ? 0.88 : hovered ? 0.5 : 0.12} /></mesh>
      {highlighted && <pointLight position={[0, 2.1, 1.15]} color="#746ee2" intensity={selected ? 0.65 : 0.25} distance={3.4} decay={2} />}
      <mesh position={[0, 0.205, 0.88]}>
        <boxGeometry args={[0.7, 0.018, 0.018]} />
        <meshBasicMaterial color={highlighted ? "#625bd5" : "#77747d"} />
      </mesh>
    </group>
  );
}

function Architecture({ phase, destinationSlug, quietMotion, onSelect, onArrive }: Props) {
  const viewport = useThree((state) => state.size);
  const mobile = viewport.width <= 760;
  const portalLayout = mobile ? mobilePortals : portalX.map((x) => [x, portalZ] as [number, number]);
  return (
    <>
      <color attach="background" args={["#f2f1ec"]} />
      <fog attach="fog" args={["#f2f1ec", 20, 39]} />
      <ambientLight intensity={0.82} />
      <hemisphereLight args={["#ffffff", "#b6b0a4", 1.05]} />
      <directionalLight position={[-5, 9, 7]} intensity={1.65} color="#fff9ed" />
      <spotLight position={[0, 8, -2]} angle={0.8} penumbra={0.76} intensity={9} distance={22} color="#d7d2ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -2]} receiveShadow>
        <planeGeometry args={[34, 34]} />
        <meshStandardMaterial color="#e8e6df" roughness={0.82} metalness={0.06} />
      </mesh>
      {/* Fine inlaid floor seams provide scale and a quiet route through the installation. */}
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={`floor-seam-${i}`} position={[-15 + i * 2.5, 0.006, -3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.012, 28]} /><meshBasicMaterial color="#d0cdc5" />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`cross-seam-${i}`} position={[0, 0.007, 6 - i * 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[32, 0.012]} /><meshBasicMaterial color="#d0cdc5" />
        </mesh>
      ))}
      {/* Continuous canopy and rear spine bind the six thresholds into one building. */}
      <mesh position={[0, 4.42, mobile ? -7.3 : -3.6]} castShadow receiveShadow>
        <boxGeometry args={[mobile ? 6.2 : 17.8, 0.18, mobile ? 13.4 : 7.2]} /><meshStandardMaterial color="#d3d0c8" roughness={0.72} metalness={0.1} />
      </mesh>
      <mesh position={[0, 2.8, mobile ? -16.7 : -8.3]} receiveShadow>
        <boxGeometry args={[mobile ? 6.4 : 18, 5.6, 0.3]} /><meshStandardMaterial color="#e0ddd5" roughness={0.78} metalness={0.06} />
      </mesh>
      {Array.from({ length: mobile ? 5 : 12 }, (_, i) => (
        <mesh key={`back-fin-${i}`} position={[mobile ? -2.4 + i * 1.2 : -8 + i * 1.45, 2.75, mobile ? -16.5 : -8.1]}>
          <boxGeometry args={[0.026, 4.7, 0.05]} /><meshStandardMaterial color="#b7b3aa" roughness={0.68} metalness={0.18} />
        </mesh>
      ))}
      {Array.from({ length: mobile ? 7 : 15 }, (_, i) => (
        <mesh key={`canopy-rib-${i}`} position={[mobile ? -2.8 + i * 0.93 : -8.4 + i * 1.2, 4.31, mobile ? -7.3 : -3.6]} castShadow>
          <boxGeometry args={[0.038, 0.12, mobile ? 12.5 : 6.55]} /><meshStandardMaterial color="#a19e97" roughness={0.52} metalness={0.28} />
        </mesh>
      ))}
      {/* Central basalt monolith: a quiet anchor behind the doorways, not a glowing orb. */}
      <group position={[0, 0, -5.65]}>
        <mesh position={[0, 1.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 3.12, 0.48]} /><meshStandardMaterial color="#66636d" roughness={0.42} metalness={0.28} />
        </mesh>
        <mesh position={[0, 3.25, 0.02]}>
          <boxGeometry args={[0.035, 0.035, 0.52]} /><meshBasicMaterial color="#625bd5" />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[1.48, 0.24, 0.86]} /><meshStandardMaterial color="#89858d" roughness={0.58} metalness={0.18} />
        </mesh>
      </group>
      {/* JXIA stands in a portal gap as the atrium guide, inside this shared canvas. */}
      {!destinationSlug && (
        <group
          position={mobile ? [0, 0.92, -2.3] : [5.2, 0.92, portalZ]}
          scale={mobile ? 0.42 : 0.64}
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
      {destinations.map((destination, index) => (
        <Portal key={destination.slug} index={index} x={portalLayout[index][0]} z={portalLayout[index][1]} onSelect={onSelect} disabled={phase !== "idle"} selected={destinationSlug === destination.slug} quietMotion={quietMotion} />
      ))}
      <CameraJourney phase={phase} destinationSlug={destinationSlug} quietMotion={quietMotion} onArrive={onArrive} />
    </>
  );
}

function CameraJourney({ phase, destinationSlug, quietMotion, onArrive }: Pick<Props, "phase" | "destinationSlug" | "quietMotion" | "onArrive">) {
  const { camera } = useThree();
  const viewport = useThree((state) => state.size);
  const pointer = useThree((state) => state.pointer);
  const mobile = viewport.width <= 760;
  const startPosition = useRef(new THREE.Vector3());
  const endPosition = useRef(new THREE.Vector3());
  const startLook = useRef(new THREE.Vector3());
  const endLook = useRef(new THREE.Vector3());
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

    if (phase === "idle" && !quietMotion && !mobile) {
      const targetX = pointer.x * 0.18;
      const targetY = 2.65 + pointer.y * 0.075;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 3.2, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.2, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, 13, 3.2, delta);
      camera.lookAt(pointer.x * 0.12, 1.48 + pointer.y * 0.035, -1.8);
    }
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
      camera={{ position: [0, 2.65, 13], fov: 36, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "low-power", alpha: false }}
      shadows={!compact}
      aria-hidden="true"
      onCreated={({ gl }) => {
        canvasElement.current = gl.domElement;
        setCanvasReady(true);
      }}
    >
      <Architecture {...props} />
    </Canvas>
  );
}
