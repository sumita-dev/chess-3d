import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { WorldPoint3D } from '../../vfx/board3dCoords';
import { computeLightningFlicker } from '../../vfx/lightningGeometry';
import type { LightningBolt3D as LightningBoltData } from '../../vfx/vfx3dSimulation';

interface TubeEntry {
  core: THREE.TubeGeometry;
  glow: THREE.TubeGeometry;
  outerAura: THREE.TubeGeometry;
}

function buildTubeEntry(pts: WorldPoint3D[], coreRadius: number, glowRadius: number): TubeEntry | null {
  if (pts.length < 2) return null;
  const curvePath = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(pts[i].x, pts[i].y, pts[i].z);
    const b = new THREE.Vector3(pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    if (a.distanceTo(b) < 1e-4) continue;
    curvePath.add(new THREE.LineCurve3(a, b));
  }
  if (curvePath.curves.length === 0) return null;
  const segs = Math.max(8, curvePath.curves.length * 2);
  return {
    core: new THREE.TubeGeometry(curvePath, segs, coreRadius, 6, false),
    glow: new THREE.TubeGeometry(curvePath, segs, glowRadius, 8, false),
    outerAura: new THREE.TubeGeometry(curvePath, segs, glowRadius * 2.15, 8, false),
  };
}

export interface LightningBoltMesh3DProps {
  bolt: LightningBoltData;
}

export function LightningBoltMesh3D({ bolt }: LightningBoltMesh3DProps) {
  const progress = bolt.maxLife > 0 ? bolt.life / bolt.maxLife : 1;
  const flicker = bolt.delay > 0 ? 0 : computeLightningFlicker(progress);

  const mainTubes = useMemo(() => {
    const built: TubeEntry[] = [];
    for (const path of bolt.paths) {
      const entry = buildTubeEntry(path, bolt.coreRadius, bolt.glowRadius);
      if (entry) built.push(entry);
    }
    return built;
  }, [bolt.paths, bolt.coreRadius, bolt.glowRadius]);

  const branchTubes = useMemo(() => {
    const built: TubeEntry[] = [];
    for (const path of bolt.branches) {
      const entry = buildTubeEntry(path, bolt.coreRadius * 0.6, bolt.glowRadius * 0.65);
      if (entry) built.push(entry);
    }
    return built;
  }, [bolt.branches, bolt.coreRadius, bolt.glowRadius]);

  // Always dispose procedural TubeGeometries to prevent GPU VRAM leaks
  useEffect(() => {
    return () => {
      for (const entry of mainTubes) {
        entry.core.dispose();
        entry.glow.dispose();
        entry.outerAura.dispose();
      }
      for (const entry of branchTubes) {
        entry.core.dispose();
        entry.glow.dispose();
        entry.outerAura.dispose();
      }
    };
  }, [mainTubes, branchTubes]);

  if (bolt.delay > 0 || flicker <= 0.02) return null;

  return (
    <group>
      {mainTubes.map((entry, idx) => (
        <group key={`m-${idx}`}>
          <mesh geometry={entry.outerAura}>
            <meshBasicMaterial
              color="#0284c7"
              transparent
              opacity={flicker * 0.48}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={entry.glow}>
            <meshBasicMaterial
              color={bolt.glowColor}
              transparent
              opacity={Math.min(1, flicker * 0.95)}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={entry.core}>
            <meshBasicMaterial
              color={bolt.coreColor}
              transparent
              opacity={Math.min(1, flicker * 1.25)}
              blending={THREE.NormalBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
      {branchTubes.map((entry, idx) => (
        <group key={`b-${idx}`}>
          <mesh geometry={entry.outerAura}>
            <meshBasicMaterial
              color="#0284c7"
              transparent
              opacity={flicker * 0.34}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={entry.glow}>
            <meshBasicMaterial
              color={bolt.glowColor}
              transparent
              opacity={Math.min(1, flicker * 0.8)}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={entry.core}>
            <meshBasicMaterial
              color={bolt.coreColor}
              transparent
              opacity={Math.min(1, flicker * 1.1)}
              blending={THREE.NormalBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {bolt.phase === 'strike' && (
        <>
          <group position={[bolt.to.x, bolt.to.y + 0.25, bolt.to.z]}>
            <mesh>
              <sphereGeometry args={[bolt.coreRadius * 3.6, 16, 16]} />
              <meshBasicMaterial
                color="#ffffff"
                transparent
                opacity={flicker}
                blending={THREE.NormalBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <mesh>
              <sphereGeometry args={[bolt.glowRadius * 2.9, 16, 16]} />
              <meshBasicMaterial
                color="#38bdf8"
                transparent
                opacity={flicker * 0.65}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
          <mesh position={[bolt.to.x, 0.13, bolt.to.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[bolt.glowRadius * 5.2, 32]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={flicker * 0.55}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </>
      )}
    </group>
  );
}
