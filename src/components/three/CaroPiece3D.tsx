import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CaroMark } from '../../engine/caroGame';
import type { ChessTheme } from '../../themes/chessThemes';
import type { WorldPoint3D } from '../../vfx/board3dCoords';

interface CaroGeometrySet {
  plinth: THREE.CylinderGeometry;
  plinthRim: THREE.TorusGeometry;
  xBar: THREE.BoxGeometry;
  xBoss: THREE.CylinderGeometry;
  oTorus: THREE.TorusGeometry;
  oCollar: THREE.TorusGeometry;
}

let cachedGeos: CaroGeometrySet | null = null;

function getCaroGeometries(): CaroGeometrySet {
  if (cachedGeos) return cachedGeos;
  cachedGeos = {
    plinth: new THREE.CylinderGeometry(0.42, 0.45, 0.08, 28),
    plinthRim: new THREE.TorusGeometry(0.42, 0.024, 10, 28),
    xBar: new THREE.BoxGeometry(0.66, 0.14, 0.145),
    xBoss: new THREE.CylinderGeometry(0.085, 0.105, 0.175, 16),
    oTorus: new THREE.TorusGeometry(0.245, 0.075, 18, 36),
    oCollar: new THREE.TorusGeometry(0.245, 0.022, 10, 36),
  };
  return cachedGeos;
}

export interface CaroPiece3DProps {
  mark: CaroMark;
  position: WorldPoint3D;
  cellSize: number;
  theme: ChessTheme;
  isLastMove: boolean;
  isWinning: boolean;
  reducedMotion: boolean;
}

export function CaroPiece3D({
  mark,
  position,
  cellSize,
  theme,
  isLastMove,
  isWinning,
  reducedMotion,
}: CaroPiece3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const spawnTimeRef = useRef<number>(performance.now());
  const geos = useMemo(() => getCaroGeometries(), []);

  useFrame((state) => {
    const grp = groupRef.current;
    if (!grp) return;

    let dropY = 0;
    let scaleBoost = 1;

    if (isLastMove && !reducedMotion) {
      const elapsed = Math.max(0, (performance.now() - spawnTimeRef.current) / 1000);
      if (elapsed < 0.28) {
        const t = elapsed / 0.28;
        const ease = 1 - Math.pow(1 - t, 3);
        dropY = (1 - ease) * 1.15;
        scaleBoost = 0.85 + ease * 0.15;
      }
    }

    if (isWinning && !reducedMotion) {
      const pulse = Math.sin(state.clock.elapsedTime * 5.2) * 0.5 + 0.5;
      dropY += 0.1 + pulse * 0.12;
      scaleBoost = 1.04 + pulse * 0.06;
    } else if (isWinning) {
      dropY += 0.08;
    }

    grp.position.set(position.x, position.y + dropY, position.z);
    grp.scale.setScalar(cellSize * scaleBoost);
  });

  const trim = theme.materials3d.trim;
  const goldAccent = theme.ui.accent;

  return (
    <group
      ref={groupRef}
      position={[position.x, position.y, position.z]}
      scale={cellSize}
    >
      {/* Carved pedestal medallion */}
      <mesh geometry={geos.plinth} position={[0, 0.04, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={mark === 'X' ? '#450a0a' : '#082f49'}
          metalness={0.35}
          roughness={0.28}
          clearcoat={0.75}
          clearcoatRoughness={0.14}
        />
      </mesh>
      <mesh
        geometry={geos.plinthRim}
        position={[0, 0.078, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <meshStandardMaterial
          color={isWinning || isLastMove ? goldAccent : trim.color}
          metalness={trim.metalness}
          roughness={trim.roughness}
          emissive={isWinning ? goldAccent : isLastMove ? goldAccent : '#000000'}
          emissiveIntensity={isWinning ? 0.85 : isLastMove ? 0.45 : 0}
        />
      </mesh>

      {mark === 'X' ? (
        <group position={[0, 0.145, 0]}>
          <mesh
            geometry={geos.xBar}
            rotation={[0, Math.PI / 4, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#dc2626"
              metalness={0.28}
              roughness={0.2}
              clearcoat={0.9}
              clearcoatRoughness={0.1}
              emissive={isWinning ? '#f59e0b' : '#450a0a'}
              emissiveIntensity={isWinning ? 0.55 : 0.18}
            />
          </mesh>
          <mesh
            geometry={geos.xBar}
            rotation={[0, -Math.PI / 4, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#dc2626"
              metalness={0.28}
              roughness={0.2}
              clearcoat={0.9}
              clearcoatRoughness={0.1}
              emissive={isWinning ? '#f59e0b' : '#450a0a'}
              emissiveIntensity={isWinning ? 0.55 : 0.18}
            />
          </mesh>
          <mesh geometry={geos.xBoss} position={[0, 0.015, 0]} castShadow>
            <meshStandardMaterial
              color={isWinning ? '#fef08a' : trim.color}
              metalness={0.92}
              roughness={0.18}
              emissive={isWinning ? goldAccent : '#78350f'}
              emissiveIntensity={isWinning ? 0.7 : 0.15}
            />
          </mesh>
        </group>
      ) : (
        <group position={[0, 0.15, 0]}>
          <mesh
            geometry={geos.oTorus}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#0284c7"
              metalness={0.34}
              roughness={0.16}
              clearcoat={0.95}
              clearcoatRoughness={0.08}
              emissive={isWinning ? '#38bdf8' : '#082f49'}
              emissiveIntensity={isWinning ? 0.65 : 0.22}
            />
          </mesh>
          <mesh
            geometry={geos.oCollar}
            position={[0, 0.068, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <meshStandardMaterial
              color={isWinning ? '#fef08a' : trim.color}
              metalness={0.94}
              roughness={0.16}
              emissive={isWinning ? goldAccent : '#0c4a6e'}
              emissiveIntensity={isWinning ? 0.75 : 0.16}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
