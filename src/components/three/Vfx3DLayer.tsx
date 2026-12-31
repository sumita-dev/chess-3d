import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vfx3DSimulation } from '../../vfx/vfx3dSimulation';
import { LightningBoltMesh3D } from './LightningBolt3D';
import { getPieceGeometries } from './pieceGeometries';

export interface Vfx3DLayerProps {
  sim: Vfx3DSimulation;
  onShakeChange: (strength: number) => void;
}

export function Vfx3DLayer({ sim, onShakeChange }: Vfx3DLayerProps) {
  const geos = useMemo(() => getPieceGeometries(), []);
  const [, setTick] = useState(0);
  const lastCountRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const hadAny =
      sim.particles.length > 0 ||
      sim.effects.length > 0 ||
      sim.flashes.length > 0 ||
      sim.lightningBolts.length > 0 ||
      sim.getCameraShake() > 0;

    if (!hadAny) {
      if (lastCountRef.current !== 0) {
        lastCountRef.current = 0;
        onShakeChange(0);
        setTick((t) => (t + 1) % 10000);
      }
      return;
    }

    sim.step(dt);
    onShakeChange(sim.getCameraShake());
    const count =
      sim.particles.length +
      sim.effects.length +
      sim.flashes.length +
      sim.lightningBolts.length;
    lastCountRef.current = count;
    setTick((t) => (t + 1) % 10000);
  });

  return (
    <group>
      {/* Dynamic flash lights on captures & checkmate */}
      {sim.flashes.map((fl, i) => {
        const t = fl.life / fl.maxLife;
        return (
          <pointLight
            key={`fl-${i}`}
            position={[fl.x, fl.y, fl.z]}
            color={fl.color}
            intensity={fl.intensity * (1 - t)}
            distance={16}
            decay={1.4}
          />
        );
      })}

      {/* Procedural 3D branching lightning bolts */}
      {sim.lightningBolts.map((bolt) => (
        <LightningBoltMesh3D key={bolt.id} bolt={bolt} />
      ))}

      {/* 3D Effects (Shockwave Torus rings, Energy beams, Pillars, Slashes, Novas) */}
      {sim.effects.map((ef) => {
        const t = Math.min(1, ef.life / ef.maxLife);
        const ease = 1 - Math.pow(1 - t, 3);
        const opacity = Math.max(0, 1 - t);
        const s = ef.startScale + (ef.endScale - ef.startScale) * ease;

        if (ef.kind === 'ring') {
          return (
            <mesh
              key={ef.id}
              geometry={geos.vfxRing}
              position={[ef.to.x, ef.to.y, ef.to.z]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={s}
            >
              <meshBasicMaterial
                color={ef.color}
                transparent
                opacity={opacity * 0.92}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          );
        }

        if (ef.kind === 'beam') {
          const vFrom = new THREE.Vector3(ef.from.x, ef.from.y, ef.from.z);
          const vTo = new THREE.Vector3(ef.to.x, ef.to.y, ef.to.z);
          const mid = vFrom.clone().add(vTo).multiplyScalar(0.5);
          const dir = vTo.clone().sub(vFrom);
          const len = Math.max(0.05, dir.length());
          const quat = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.normalize()
          );

          return (
            <group key={ef.id} position={mid} quaternion={quat}>
              <mesh geometry={geos.vfxBeam} scale={[s, len, s]}>
                <meshBasicMaterial
                  color={ef.color}
                  transparent
                  opacity={opacity * 0.85}
                  blending={THREE.AdditiveBlending}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh geometry={geos.vfxBeam} scale={[s * 0.45, len, s * 0.45]}>
                <meshBasicMaterial
                  color={ef.secondaryColor}
                  transparent
                  opacity={opacity}
                  blending={THREE.AdditiveBlending}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          );
        }

        if (ef.kind === 'pillar') {
          const height = Math.max(1, ef.to.y - ef.from.y);
          return (
            <mesh
              key={ef.id}
              geometry={geos.vfxPillar}
              position={[ef.from.x, ef.from.y + height / 2, ef.from.z]}
              scale={[s, height, s]}
            >
              <meshBasicMaterial
                color={ef.color}
                transparent
                opacity={opacity * 0.65}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          );
        }

        if (ef.kind === 'slash') {
          return (
            <group key={ef.id} position={[ef.to.x, ef.to.y + 0.15, ef.to.z]} scale={s}>
              <mesh geometry={geos.vfxSlash} rotation={[0, Math.PI / 4, 0.25]}>
                <meshBasicMaterial
                  color={ef.color}
                  transparent
                  opacity={opacity}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              <mesh geometry={geos.vfxSlash} rotation={[0, -Math.PI / 4, -0.25]}>
                <meshBasicMaterial
                  color={ef.secondaryColor}
                  transparent
                  opacity={opacity * 0.9}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          );
        }

        // Sovereign Nova: 3 orthogonal rotating energy rings + glowing core
        return (
          <group key={ef.id} position={[ef.to.x, ef.to.y, ef.to.z]} rotation={[t * 2, t * 3, 0]}>
            <mesh geometry={geos.vfxRing} scale={s}>
              <meshBasicMaterial
                color={ef.color}
                transparent
                opacity={opacity * 0.9}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh geometry={geos.vfxRing} rotation={[Math.PI / 2, 0, 0]} scale={s * 0.85}>
              <meshBasicMaterial
                color={ef.secondaryColor}
                transparent
                opacity={opacity * 0.85}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh geometry={geos.vfxRing} rotation={[0, Math.PI / 2, Math.PI / 4]} scale={s * 0.72}>
              <meshBasicMaterial
                color={ef.color}
                transparent
                opacity={opacity * 0.75}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh geometry={geos.vfxSphere} scale={s * 0.28}>
              <meshBasicMaterial
                color="#ffffff"
                transparent
                opacity={opacity * 0.8}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* 3D Particles */}
      {sim.particles.map((p) => {
        const opacity = Math.max(0, 1 - p.life / p.maxLife);
        const geo =
          p.kind === 'octahedron'
            ? geos.vfxOcta
            : p.kind === 'shard'
              ? geos.vfxShard
              : geos.vfxSphere;
        return (
          <mesh
            key={p.id}
            geometry={geo}
            position={[p.x, p.y, p.z]}
            rotation={[p.rx, p.ry, 0]}
            scale={p.size * (0.4 + 0.6 * opacity)}
          >
            <meshBasicMaterial
              color={p.color}
              transparent
              opacity={opacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
