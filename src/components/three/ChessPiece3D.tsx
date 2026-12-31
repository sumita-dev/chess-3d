import { useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Crown } from 'lucide-react';
import type * as THREE from 'three';
import type { Color, PieceSymbol, Square } from '../../engine/chessGame';
import type { ChessTheme } from '../../themes/chessThemes';
import { squareToWorld3D } from '../../vfx/board3dCoords';
import { getPieceGeometries } from './pieceGeometries';

export interface ActiveMoveAnim3D {
  piece: PieceSymbol;
  color: Color;
  from: Square;
  to: Square;
  startTime: number;
  durationMs: number;
  arcHeightWorld: number;
}

export interface ChessPiece3DProps {
  square: Square;
  type: PieceSymbol;
  color: Color;
  theme: ChessTheme;
  isSelected: boolean;
  isInteractive: boolean;
  isTabletop: boolean;
  reducedMotion: boolean;
  kingPlayerName?: string;
  moveAnim?: ActiveMoveAnim3D;
  onSelect: (square: Square) => void;
}

export function ChessPiece3D({
  square,
  type,
  color,
  theme,
  isSelected,
  isInteractive,
  isTabletop,
  reducedMotion,
  kingPlayerName,
  moveAnim,
  onSelect,
}: ChessPiece3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const armillaryRef = useRef<THREE.Group>(null);
  const liftProgressRef = useRef(0);

  const geos = useMemo(() => getPieceGeometries(), []);
  const targetPos = useMemo(() => squareToWorld3D(square, 0), [square]);

  const pieceMat = color === 'w' ? theme.materials3d.whitePiece : theme.materials3d.blackPiece;
  const trimMat = theme.materials3d.trim;
  const style = theme.materials3d.geometryStyle;

  // White faces -Z (toward rank 8), Black faces +Z (toward rank 1)
  const facingYaw = color === 'w' ? 0 : Math.PI;

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return;

    const nowMs = performance.now();
    let x = targetPos.x;
    let z = targetPos.z;
    let moveY = 0;

    if (moveAnim) {
      const p = Math.min(1, Math.max(0, (nowMs - moveAnim.startTime) / moveAnim.durationMs));
      const ease = 1 - Math.pow(1 - p, 3);
      const fromW = squareToWorld3D(moveAnim.from, 0);
      const toW = squareToWorld3D(moveAnim.to, 0);
      x = fromW.x + (toW.x - fromW.x) * ease;
      z = fromW.z + (toW.z - fromW.z) * ease;
      if (!reducedMotion && moveAnim.arcHeightWorld > 0) {
        moveY = Math.sin(p * Math.PI) * moveAnim.arcHeightWorld;
      }
    }

    root.position.set(x, 0.08, z);

    // Spring-launch lift & rhythmic levitation when piece is selected
    const desiredLift = isSelected ? 1 : 0;
    const liftSpeed = isSelected ? 11 : 13;
    liftProgressRef.current += (desiredLift - liftProgressRef.current) * Math.min(1, dt * liftSpeed);

    const t = state.clock.elapsedTime;
    const lp = liftProgressRef.current;
    const hoverWave = !reducedMotion && isSelected ? Math.sin(t * 4.4) * 0.11 : 0;
    const liftHeight = lp * (reducedMotion ? 0.36 : 0.88) + hoverWave;

    body.position.y = liftHeight + moveY;
    const tilt = !reducedMotion && isSelected ? Math.sin(t * 2.8) * 0.08 : 0;
    body.rotation.set(tilt * 0.5, facingYaw, tilt);
    const s = 1 + lp * (reducedMotion ? 0.05 : 0.11) + (moveY > 0.1 ? 0.06 : 0);
    body.scale.setScalar(s);

    if (haloRef.current) {
      haloRef.current.visible = lp > 0.04;
      haloRef.current.rotation.z = t * 1.8;
      haloRef.current.scale.setScalar(0.85 + lp * 0.45 + hoverWave * 0.4);
    }

    if (shadowRef.current) {
      const h = liftHeight + moveY;
      const shScale = Math.max(0.48, 1 - h * 0.24);
      shadowRef.current.scale.set(shScale, shScale, 1);
      const mat = shadowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0.18, 0.46 - h * 0.16);
    }

    if (armillaryRef.current) {
      armillaryRef.current.rotation.y = t * 0.9;
      armillaryRef.current.rotation.x = Math.sin(t * 0.6) * 0.22;
    }
  });

  // In 3D world space, board coordinates stay fixed while the camera orbits,
  // so White's back edge is always +Z and Black's back edge is always -Z.
  const nameplateZOffset = color === 'w' ? 0.72 : -0.78;
  const nameplateYOffset = color === 'w' ? 0.14 : 1.75;

  return (
    <group ref={rootRef} position={[targetPos.x, 0.08, targetPos.z]}>
      {/* Grounded contact shadow (shrinks & softens as piece lifts into the air) */}
      <mesh
        ref={shadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
      >
        <circleGeometry args={[0.37, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* Levitation spinning golden ring below lifted piece */}
      <mesh
        ref={haloRef}
        visible={false}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 0]}
        geometry={geos.thinRing}
      >
        <meshBasicMaterial
          color={theme.vfx.palette.primary}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* FULL untruncated player nameplate behind each King */}
      {type === 'k' && kingPlayerName && (
        <Html
          position={[0, nameplateYOffset, nameplateZOffset]}
          center
          style={{ pointerEvents: 'none', userSelect: 'none' }}
          zIndexRange={[10, 0]}
        >
          <div
            data-testid={`king-nameplate-${color}`}
            className={`inline-flex w-max items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold leading-none shadow-lg border whitespace-nowrap ${
              isTabletop && color === 'b' ? 'rotate-180' : ''
            }`}
            style={{
              background:
                color === 'w'
                  ? 'rgba(248, 250, 252, 0.96)'
                  : 'rgba(15, 23, 42, 0.96)',
              color: color === 'w' ? '#0f172a' : '#f8fafc',
              borderColor: theme.ui.accent,
            }}
          >
            <Crown className="h-3 w-3 shrink-0" style={{ color: theme.ui.accent }} />
            <span>{kingPlayerName}</span>
          </div>
        </Html>
      )}

      {/* Sculpted 3D piece body */}
      <group
        ref={bodyRef}
        onClick={(e) => {
          if (!isInteractive) return;
          e.stopPropagation();
          onSelect(square);
        }}
        onPointerOver={() => {
          if (isInteractive) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Metallic trimmed base collar */}
        <mesh
          geometry={geos.baseRing}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0.08, 0]}
          castShadow
        >
          <meshStandardMaterial
            color={trimMat.color}
            metalness={trimMat.metalness}
            roughness={trimMat.roughness}
            emissive={trimMat.emissive ?? '#000000'}
            emissiveIntensity={trimMat.emissiveIntensity ?? 0}
          />
        </mesh>

        {/* Da Vinci gear teeth around pedestal */}
        {style === 'davinci' &&
          [0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
            const a = (Math.PI * 2 * idx) / 8;
            return (
              <mesh
                key={idx}
                geometry={geos.gearTooth}
                position={[Math.cos(a) * 0.34, 0.06, Math.sin(a) * 0.34]}
                rotation={[0, -a, 0]}
                castShadow
              >
                <meshStandardMaterial
                  color={trimMat.color}
                  metalness={trimMat.metalness}
                  roughness={trimMat.roughness}
                />
              </mesh>
            );
          })}

        {type === 'p' && (
          <>
            <mesh geometry={geos.pawnBody} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.4}
                clearcoatRoughness={pieceMat.clearcoatRoughness ?? 0.2}
                emissive={pieceMat.emissive ?? '#000000'}
                emissiveIntensity={pieceMat.emissiveIntensity ?? 0}
              />
            </mesh>
            <mesh geometry={geos.pawnHead} position={[0, 0.78, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.6}
                clearcoatRoughness={pieceMat.clearcoatRoughness ?? 0.14}
              />
            </mesh>
            {style === 'davinci' && (
              <mesh
                geometry={geos.thinRing}
                position={[0, 0.78, 0]}
                rotation={[Math.PI * 0.35, 0.4, 0]}
                scale={0.62}
              >
                <meshStandardMaterial color={trimMat.color} metalness={0.92} roughness={0.2} />
              </mesh>
            )}
          </>
        )}

        {type === 'r' && (
          <>
            <mesh geometry={geos.rookBody} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.4}
                emissive={pieceMat.emissive ?? '#000000'}
                emissiveIntensity={pieceMat.emissiveIntensity ?? 0}
              />
            </mesh>
            <mesh geometry={geos.rookTurret} position={[0, 0.90, 0]} castShadow>
              <meshStandardMaterial
                color={trimMat.color}
                metalness={trimMat.metalness}
                roughness={trimMat.roughness}
              />
            </mesh>
            {style === 'versailles' ? (
              // Loire château conical turret roof
              <mesh position={[0, 1.15, 0]} castShadow>
                <coneGeometry args={[0.31, 0.42, 20]} />
                <meshPhysicalMaterial
                  color={pieceMat.color}
                  metalness={pieceMat.metalness}
                  roughness={pieceMat.roughness}
                  clearcoat={0.9}
                />
              </mesh>
            ) : (
              [0, 1, 2, 3, 4, 5].map((i) => {
                const a = (Math.PI * 2 * i) / 6;
                return (
                  <mesh
                    key={i}
                    geometry={geos.rookMerlon}
                    position={[Math.cos(a) * 0.21, 1.03, Math.sin(a) * 0.21]}
                    rotation={[0, -a, 0]}
                    castShadow
                  >
                    <meshPhysicalMaterial
                      color={pieceMat.color}
                      metalness={pieceMat.metalness}
                      roughness={pieceMat.roughness}
                      clearcoat={0.6}
                    />
                  </mesh>
                );
              })
            )}
          </>
        )}

        {type === 'n' && (
          <>
            <mesh geometry={geos.knightBase} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.5}
              />
            </mesh>
            <mesh geometry={geos.knightHead} position={[0, 0.24, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.65}
                emissive={pieceMat.emissive ?? '#000000'}
                emissiveIntensity={pieceMat.emissiveIntensity ?? 0}
              />
            </mesh>
            {/* Gilded mane ridge accent */}
            <mesh position={[0, 0.68, 0.14]} rotation={[0.45, 0, 0]} castShadow>
              <boxGeometry args={[0.08, 0.42, 0.1]} />
              <meshStandardMaterial color={trimMat.color} metalness={0.92} roughness={0.2} />
            </mesh>
            {style === 'versailles' && (
              <mesh position={[0, 1.04, 0.08]} rotation={[-0.35, 0, 0]} castShadow>
                <coneGeometry args={[0.09, 0.26, 10]} />
                <meshStandardMaterial color={trimMat.color} metalness={0.9} roughness={0.2} />
              </mesh>
            )}
          </>
        )}

        {type === 'b' && (
          <>
            <mesh geometry={geos.bishopBody} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.6}
                emissive={pieceMat.emissive ?? '#000000'}
                emissiveIntensity={pieceMat.emissiveIntensity ?? 0}
              />
            </mesh>
            <mesh geometry={geos.bishopMitre} position={[0, 0.66, 0]} castShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={0.85}
              />
            </mesh>
            <mesh
              geometry={geos.baseRing}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0.64, 0]}
              scale={0.6}
            >
              <meshStandardMaterial color={trimMat.color} metalness={0.92} roughness={0.2} />
            </mesh>
            <mesh geometry={geos.smallOrb} position={[0, 1.18, 0]} castShadow>
              <meshStandardMaterial color={trimMat.color} metalness={0.95} roughness={0.16} />
            </mesh>
          </>
        )}

        {type === 'q' && (
          <>
            <mesh geometry={geos.queenBody} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.7}
                emissive={pieceMat.emissive ?? '#000000'}
                emissiveIntensity={pieceMat.emissiveIntensity ?? 0}
              />
            </mesh>
            <mesh
              geometry={geos.baseRing}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0.96, 0]}
              scale={0.78}
            >
              <meshStandardMaterial color={trimMat.color} metalness={0.94} roughness={0.18} />
            </mesh>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (Math.PI * 2 * i) / 8;
              return (
                <mesh
                  key={i}
                  geometry={geos.queenCrownPoint}
                  position={[Math.cos(a) * 0.22, 1.24, Math.sin(a) * 0.22]}
                  castShadow
                >
                  <meshStandardMaterial color={trimMat.color} metalness={0.92} roughness={0.18} />
                </mesh>
              );
            })}
            <mesh geometry={geos.smallOrb} position={[0, 1.36, 0]} castShadow>
              <meshStandardMaterial
                color={style === 'medici' ? theme.materials3d.accentGem : trimMat.color}
                metalness={0.92}
                roughness={0.14}
              />
            </mesh>
          </>
        )}

        {type === 'k' && (
          <>
            <mesh geometry={geos.kingBody} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={pieceMat.color}
                metalness={pieceMat.metalness}
                roughness={pieceMat.roughness}
                clearcoat={pieceMat.clearcoat ?? 0.7}
                emissive={pieceMat.emissive ?? '#000000'}
                emissiveIntensity={pieceMat.emissiveIntensity ?? 0}
              />
            </mesh>
            <mesh
              geometry={geos.baseRing}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 1.02, 0]}
              scale={0.86}
            >
              <meshStandardMaterial color={trimMat.color} metalness={0.94} roughness={0.18} />
            </mesh>

            {/* Architectural crown variations across 6 3D styles */}
            {style === 'venice' ? (
              // Doge's iconic Horned Corno Ducale
              <mesh position={[0, 1.34, 0]} rotation={[0.18, 0, 0]} castShadow>
                <coneGeometry args={[0.24, 0.42, 16]} />
                <meshPhysicalMaterial
                  color={pieceMat.color}
                  metalness={pieceMat.metalness}
                  roughness={pieceMat.roughness}
                  clearcoat={0.95}
                />
              </mesh>
            ) : (
              <mesh geometry={geos.kingDome} position={[0, 1.22, 0]} castShadow>
                <meshPhysicalMaterial
                  color={pieceMat.color}
                  metalness={pieceMat.metalness}
                  roughness={pieceMat.roughness}
                  clearcoat={0.9}
                />
              </mesh>
            )}

            {/* Golden royal cross */}
            <mesh position={[0, 1.54, 0]} castShadow>
              <boxGeometry args={[0.065, 0.28, 0.065]} />
              <meshStandardMaterial color={trimMat.color} metalness={0.95} roughness={0.16} />
            </mesh>
            <mesh position={[0, 1.58, 0]} castShadow>
              <boxGeometry args={[0.20, 0.065, 0.065]} />
              <meshStandardMaterial color={trimMat.color} metalness={0.95} roughness={0.16} />
            </mesh>

            {/* Vatican & Medici golden cupola ribs */}
            {(style === 'vatican' || style === 'medici') &&
              [0, 1, 2, 3].map((i) => (
                <mesh
                  key={i}
                  geometry={geos.thinRing}
                  position={[0, 1.24, 0]}
                  rotation={[0, (Math.PI * i) / 4, 0]}
                  scale={0.72}
                >
                  <meshStandardMaterial color={trimMat.color} metalness={0.94} roughness={0.18} />
                </mesh>
              ))}
          </>
        )}

        {/* Da Vinci spinning astronomical armillary rings on royal/bishop pieces */}
        {style === 'davinci' && (type === 'k' || type === 'q' || type === 'b') && (
          <group ref={armillaryRef} position={[0, type === 'b' ? 0.92 : 1.18, 0]}>
            <mesh geometry={geos.thinRing} rotation={[0.55, 0, 0]} scale={type === 'b' ? 0.92 : 1.18}>
              <meshStandardMaterial
                color={trimMat.color}
                metalness={0.95}
                roughness={0.16}
                emissive={trimMat.color}
                emissiveIntensity={0.22}
              />
            </mesh>
            <mesh geometry={geos.thinRing} rotation={[-0.55, Math.PI / 2, 0]} scale={type === 'b' ? 0.85 : 1.05}>
              <meshStandardMaterial color={trimMat.color} metalness={0.95} roughness={0.16} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
