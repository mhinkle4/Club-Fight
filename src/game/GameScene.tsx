import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Coin, Projectile, Spawned, Vec2 } from "./types";

type Props = {
  reduceMotion: boolean;
  arenaRadius: number;
  playerPos: Vec2;
  playerRadius: number;
  playerIFrames: boolean;
  enemies: Spawned[];
  projectiles: Projectile[];
  coins: Coin[];
  onArenaClick?: () => void;
};

function GlowMat({ color, intensity = 1.1 }: { color: string; intensity?: number }) {
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color),
      emissiveIntensity: intensity,
      roughness: 0.2,
      metalness: 0.15,
    });
    return m;
  }, [color, intensity]);
  return <primitive object={mat} attach="material" />;
}

export function GameScene({
  reduceMotion,
  arenaRadius,
  playerPos,
  playerRadius,
  playerIFrames,
  enemies,
  projectiles,
  coins,
  onArenaClick,
}: Props) {
  const camTarget = useRef(new THREE.Vector3(0, 0, 0));
  const floorRef = useRef<THREE.Mesh>(null);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;

    camTarget.current.set(playerPos.x, 0, playerPos.z);
    const base = new THREE.Vector3(playerPos.x, 10.5, playerPos.z + 8.0);
    state.camera.position.lerp(base, 1 - Math.pow(0.001, dt));
    // Keep camera rotation locked to a fixed angle.
    state.camera.rotation.set(-0.92, 0, 0);

    const floor = floorRef.current;
    if (floor && !reduceMotion) {
      // subtle breathing glow
      const m = floor.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 0.25 + 0.08 * Math.sin(t * 0.9);
    }
  });

  const onPointerDown: ThreeElements["mesh"]["onPointerDown"] = () => {
    onArenaClick?.();
  };

  return (
    <>
      <color attach="background" args={["#05060a"]} />
      <fog attach="fog" args={["#05060a", 9, 22]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 10, 4]} intensity={1.2} />
      <pointLight position={[0, 6, 0]} intensity={2.0} color="#60a5fa" distance={22} />
      <pointLight position={[-6, 4, -6]} intensity={1.6} color="#f472b6" distance={20} />

      {/* Floor */}
      <mesh ref={floorRef} rotation-x={-Math.PI / 2} onPointerDown={onPointerDown}>
        <circleGeometry args={[arenaRadius, 64]} />
        <meshStandardMaterial color="#0b1020" emissive="#0b1020" emissiveIntensity={0.25} roughness={0.8} metalness={0.1} />
      </mesh>

      {/* Arena ring */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]}>
        <ringGeometry args={[arenaRadius - 0.18, arenaRadius + 0.16, 96]} />
        <meshStandardMaterial color="#111827" emissive="#3b82f6" emissiveIntensity={0.45} roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Player */}
      <mesh position={[playerPos.x, playerRadius, playerPos.z]}>
        <capsuleGeometry args={[playerRadius * 0.65, playerRadius * 1.2, 8, 16]} />
        <meshStandardMaterial
          color={playerIFrames ? "#93c5fd" : "#a78bfa"}
          emissive={playerIFrames ? "#60a5fa" : "#7c3aed"}
          emissiveIntensity={playerIFrames ? 1.8 : 1.2}
          roughness={0.15}
          metalness={0.25}
          transparent
          opacity={playerIFrames ? 0.75 : 1}
        />
      </mesh>

      {/* Enemies */}
      {enemies.map((e) => (
        <mesh key={e.id} position={[e.pos.x, e.r, e.pos.z]}>
          <boxGeometry args={[e.r * 1.8, e.r * 1.8, e.r * 1.8]} />
          <GlowMat color={e.kind === "chaser" ? "#22c55e" : "#fb7185"} intensity={e.kind === "chaser" ? 1.35 : 1.2} />
        </mesh>
      ))}

      {/* Player projectiles */}
      {projectiles.map((p) => (
        <mesh key={p.id} position={[p.pos.x, p.r, p.pos.z]}>
          <sphereGeometry args={[p.r, 16, 16]} />
          <GlowMat color="#22c55e" intensity={1.8} />
        </mesh>
      ))}

      {/* Coin drops */}
      {coins.map((coin) => (
        <mesh key={coin.id} position={[coin.pos.x, coin.r, coin.pos.z]}>
          <coneGeometry args={[coin.r, coin.r * 1.35, 4]} />
          <GlowMat color="#facc15" intensity={1.3} />
        </mesh>
      ))}
    </>
  );
}

