import { useEffect, useMemo, useRef } from 'react';
import { Html, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Color, MoveRecord, PieceCell, Square } from '../../engine/chessGame';
import type { LegalTarget } from '../../engine/pieceGuide';
import type { ChessTheme } from '../../themes/chessThemes';
import { squareToWorld3D } from '../../vfx/board3dCoords';
import { PIECE_VFX_CONFIG } from '../../vfx/pieceVfxConfig';
import { Vfx3DSimulation } from '../../vfx/vfx3dSimulation';
import type { BoardViewMode } from '../ChessBoard';
import { ChessPiece3D, type ActiveMoveAnim3D } from './ChessPiece3D';
import { Vfx3DLayer } from './Vfx3DLayer';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export interface ChessScene3DProps {
  board: (PieceCell | null)[][];
  turn: Color;
  theme: ChessTheme;
  playerNames: { w: string; b: string };
  viewMode: BoardViewMode;
  manualFlip: boolean;
  freeCameraOrbit: boolean;
  selectedSquare: Square | null;
  legalTargets: LegalTarget[];
  lastMove: MoveRecord | null;
  checkSquare: Square | null;
  disabled: boolean;
  reducedMotion: boolean;
  lastMoveEventSeq: number;
  resetCameraSeq: number;
  isFullscreen?: boolean;
  onSquareClick: (square: Square) => void;
}

export function ChessScene3D({
  board,
  turn,
  theme,
  playerNames,
  viewMode,
  manualFlip,
  freeCameraOrbit,
  selectedSquare,
  legalTargets,
  lastMove,
  checkSquare,
  disabled,
  reducedMotion,
  lastMoveEventSeq,
  resetCameraSeq,
  isFullscreen = false,
  onSquareClick,
}: ChessScene3DProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const vfxSimRef = useRef<Vfx3DSimulation>(new Vfx3DSimulation({ reducedMotion }));
  const shakeRef = useRef(0);
  const lastEmittedSeqRef = useRef(0);
  const prevSelectedRef = useRef<Square | null>(null);
  const moveAnimsRef = useRef<Map<Square, ActiveMoveAnim3D>>(new Map());
  const cameraAnimatingRef = useRef(false);
  const desiredCamPosRef = useRef(new THREE.Vector3(0, 11.4, 10.2));

  const isBoardFlipped =
    viewMode === 'auto-flip' ? turn === 'b' : viewMode === 'fixed' ? manualFlip : false;

  useEffect(() => {
    vfxSimRef.current.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Smooth camera transition when switching view mode, auto-flip, manual flip, locking orbit, toggling fullscreen, or pressing reset camera
  useEffect(() => {
    if (viewMode === 'tabletop') {
      if (isFullscreen) {
        desiredCamPosRef.current.set(0, 12.2, 0.35);
      } else {
        desiredCamPosRef.current.set(0, 14.4, 0.45);
      }
    } else if (isBoardFlipped) {
      if (isFullscreen) {
        desiredCamPosRef.current.set(0, 9.6, -8.6);
      } else {
        desiredCamPosRef.current.set(0, 11.4, -10.2);
      }
    } else {
      if (isFullscreen) {
        desiredCamPosRef.current.set(0, 9.6, 8.6);
      } else {
        desiredCamPosRef.current.set(0, 11.4, 10.2);
      }
    }
    cameraAnimatingRef.current = true;
  }, [viewMode, isBoardFlipped, resetCameraSeq, freeCameraOrbit, isFullscreen]);

  // Trigger 3D lift swirl VFX when picking up a piece
  useEffect(() => {
    if (selectedSquare === prevSelectedRef.current) return;
    prevSelectedRef.current = selectedSquare;
    if (!selectedSquare) return;
    vfxSimRef.current.emitLift(selectedSquare, theme);
  }, [selectedSquare, theme]);

  // Trigger 3D piece motion + 3D VFX on every new move
  useEffect(() => {
    if (lastMoveEventSeq === 0) {
      lastEmittedSeqRef.current = 0;
      vfxSimRef.current.clear();
      moveAnimsRef.current.clear();
      return;
    }
    if (!lastMove || lastMoveEventSeq === lastEmittedSeqRef.current) return;
    lastEmittedSeqRef.current = lastMoveEventSeq;

    const now = performance.now();
    const profile = PIECE_VFX_CONFIG[lastMove.piece].motionProfile;
    const duration = reducedMotion ? Math.round(profile.durationMs * 0.6) : profile.durationMs + 40;
    const arcWorld = lastMove.piece === 'n' ? 2.15 : lastMove.piece === 'q' ? 0.5 : 0.18;

    moveAnimsRef.current.set(lastMove.to, {
      piece: lastMove.isPromotion && lastMove.promotedTo ? lastMove.promotedTo : lastMove.piece,
      color: lastMove.color,
      from: lastMove.from,
      to: lastMove.to,
      startTime: now,
      durationMs: duration,
      arcHeightWorld: arcWorld,
    });

    if (lastMove.isCastling && lastMove.castlingRookMove) {
      moveAnimsRef.current.set(lastMove.castlingRookMove.to, {
        piece: 'r',
        color: lastMove.color,
        from: lastMove.castlingRookMove.from,
        to: lastMove.castlingRookMove.to,
        startTime: now,
        durationMs: duration,
        arcHeightWorld: 0.12,
      });
    }

    vfxSimRef.current.emitMove(lastMove, theme);
  }, [lastMoveEventSeq, lastMove, theme, reducedMotion]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);

    if (cameraAnimatingRef.current) {
      camera.position.lerp(desiredCamPosRef.current, Math.min(1, dt * 5.2));
      if (controlsRef.current) {
        controlsRef.current.target.lerp(new THREE.Vector3(0, 0.25, 0), Math.min(1, dt * 6));
        controlsRef.current.update();
      }
      if (camera.position.distanceTo(desiredCamPosRef.current) < 0.06) {
        cameraAnimatingRef.current = false;
      }
    }

    if (shakeRef.current > 0.005) {
      const amt = shakeRef.current * 0.22;
      camera.position.x += (Math.random() - 0.5) * amt;
      camera.position.y += (Math.random() - 0.5) * amt;
    }

    // Expire completed move animations
    const now = performance.now();
    for (const [sq, anim] of moveAnimsRef.current.entries()) {
      if (now - anim.startTime > anim.durationMs + 40) {
        moveAnimsRef.current.delete(sq);
      }
    }
  });

  const legalMap = useMemo(() => {
    const map = new Map<Square, LegalTarget>();
    for (const t of legalTargets) {
      map.set(t.to, t);
    }
    return map;
  }, [legalTargets]);

  const pieces = useMemo(() => {
    const list: PieceCell[] = [];
    for (const row of board) {
      for (const cell of row) {
        if (cell) list.push(cell);
      }
    }
    return list;
  }, [board]);

  const m = theme.materials3d;

  return (
    <>
      <color attach="background" args={[m.fogColor]} />
      <fog attach="fog" args={[m.fogColor, 18, 36]} />

      {/* Museum 3-point lighting (100% offline, no external HDRI fetch) */}
      <ambientLight intensity={0.62} />
      <hemisphereLight args={['#ffffff', m.floorColor, 0.68]} />
      <directionalLight
        position={[6.5, 13.5, 7.5]}
        intensity={1.75}
        color={m.keyLightColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0002}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-7, 8, -7]} intensity={0.85} color={m.rimLightColor} />
      <pointLight position={[0, 4.5, 0]} intensity={0.55} color={theme.vfx.palette.primary} distance={14} />

      <OrbitControls
        ref={controlsRef}
        enabled={freeCameraOrbit}
        enableRotate={freeCameraOrbit}
        enableZoom={freeCameraOrbit}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={6.2}
        maxDistance={24}
        maxPolarAngle={Math.PI * 0.46}
        onStart={() => {
          if (freeCameraOrbit) {
            cameraAnimatingRef.current = false;
          }
        }}
      />

      {/* Matte gallery floor below board */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color={m.floorColor} roughness={0.92} metalness={0.08} />
      </mesh>

      {/* Ornate 3D beveled frame slab (top at y = 0.04, strictly below tile tops at y = 0.08 to prevent Z-fighting) */}
      <mesh position={[0, -0.22, 0]} receiveShadow castShadow>
        <boxGeometry args={[8.96, 0.48, 8.96]} />
        <meshStandardMaterial
          color={m.frame}
          metalness={m.frameMetalness}
          roughness={m.frameRoughness}
        />
      </mesh>
      <mesh position={[0, 0.0, 0]} receiveShadow>
        <boxGeometry args={[8.14, 0.08, 8.14]} />
        <meshStandardMaterial color={m.darkTile} roughness={0.55} metalness={0.2} />
      </mesh>

      {/* 64 Individual 3D Board Tiles + Beginner Legal Move Beacons */}
      {RANKS.map((rank) =>
        FILES.map((file) => {
          const square = `${file}${rank}` as Square;
          const fileIdx = FILES.indexOf(file);
          const rankNum = Number(rank);
          const isLight = (fileIdx + rankNum) % 2 === 1;
          const pos = squareToWorld3D(square, 0);
          const isSelected = selectedSquare === square;
          const isLastMoveSq =
            lastMove !== null && (lastMove.from === square || lastMove.to === square);
          const legalInfo = legalMap.get(square);
          const isCapture =
            legalInfo?.isCapture === true || legalInfo?.moveKind === 'en-passant';
          const isChecked = checkSquare === square;

          const specialLabel =
            legalInfo?.moveKind === 'en-passant'
              ? 'Qua đường'
              : legalInfo?.moveKind === 'castle'
                ? 'Nhập thành'
                : legalInfo?.moveKind === 'promotion'
                  ? 'Phong cấp'
                  : isCapture
                    ? 'Ăn'
                    : null;

          return (
            <group key={square} position={[pos.x, 0, pos.z]}>
              <mesh
                position={[0, 0.055, 0]}
                receiveShadow
                onClick={(e) => {
                  if (disabled) return;
                  e.stopPropagation();
                  onSquareClick(square);
                }}
                onPointerOver={() => {
                  if (!disabled && (legalInfo || isSelected)) {
                    document.body.style.cursor = 'pointer';
                  }
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto';
                }}
              >
                <boxGeometry args={[0.988, 0.05, 0.988]} />
                <meshStandardMaterial
                  color={isLight ? m.lightTile : m.darkTile}
                  roughness={m.tileRoughness}
                  metalness={isLight ? 0.08 : 0.16}
                  emissive={
                    isChecked
                      ? '#ef4444'
                      : isSelected
                        ? theme.vfx.palette.primary
                        : isLastMoveSq
                          ? theme.vfx.palette.secondary
                          : '#000000'
                  }
                  emissiveIntensity={isChecked ? 0.55 : isSelected ? 0.42 : isLastMoveSq ? 0.22 : 0}
                />
              </mesh>

              {/* Legal target beacon (teaches beginners every allowed square) */}
              {legalInfo && !isCapture && (
                <group position={[0, 0.12, 0]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.24, 24]} />
                    <meshBasicMaterial
                      color={
                        legalInfo.moveKind === 'castle' || legalInfo.moveKind === 'promotion'
                          ? '#38bdf8'
                          : theme.vfx.palette.primary
                      }
                      transparent
                      opacity={0.78}
                    />
                  </mesh>
                  <mesh position={[0, 0.16, 0]}>
                    <octahedronGeometry args={[0.10, 0]} />
                    <meshBasicMaterial
                      color={
                        legalInfo.moveKind === 'castle' || legalInfo.moveKind === 'promotion'
                          ? '#7dd3fc'
                          : '#fef08a'
                      }
                    />
                  </mesh>
                  <Html position={[0, 0.06, 0.34]} center style={{ pointerEvents: 'none' }}>
                    <span
                      className="rounded px-1.5 py-0 text-[10px] font-extrabold text-white shadow whitespace-nowrap"
                      style={{
                        backgroundColor:
                          legalInfo.moveKind === 'castle' || legalInfo.moveKind === 'promotion'
                            ? 'rgba(2, 132, 199, 0.92)'
                            : 'rgba(15, 23, 42, 0.85)',
                      }}
                    >
                      {specialLabel ?? square}
                    </span>
                  </Html>
                </group>
              )}

              {/* Capture / En-passant 3D target frame */}
              {legalInfo && isCapture && (
                <group position={[0, 0.11, 0]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.42, 0.045, 10, 32]} />
                    <meshBasicMaterial color={theme.vfx.palette.capture} />
                  </mesh>
                  <Html position={[0, 0.25, 0.38]} center style={{ pointerEvents: 'none' }}>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-black text-white shadow whitespace-nowrap"
                      style={{ backgroundColor: theme.vfx.palette.capture }}
                    >
                      {specialLabel ?? 'Ăn'}
                    </span>
                  </Html>
                </group>
              )}

              {/* Check pulsing red warning ring */}
              {isChecked && (
                <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.46, 0.055, 12, 32]} />
                  <meshBasicMaterial color="#ef4444" />
                </mesh>
              )}
            </group>
          );
        })
      )}

      {/* 3D Coordinate Labels along frame rim */}
      {FILES.map((file, i) => (
        <Html
          key={`f-${file}`}
          position={[i - 3.5, 0.09, 4.22]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <span
            className="text-[10px] font-black uppercase opacity-80"
            style={{ color: theme.ui.textPrimary }}
          >
            {file}
          </span>
        </Html>
      ))}
      {RANKS.map((rank, i) => (
        <Html
          key={`r-${rank}`}
          position={[-4.22, 0.09, i - 3.5]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <span
            className="text-[10px] font-black opacity-80"
            style={{ color: theme.ui.textPrimary }}
          >
            {rank}
          </span>
        </Html>
      ))}

      {/* 32 Sculpted 3D Chess Pieces */}
      {pieces.map((cell) => (
        <ChessPiece3D
          key={`${cell.square}-${cell.color}-${cell.type}`}
          square={cell.square}
          type={cell.type}
          color={cell.color}
          theme={theme}
          isSelected={selectedSquare === cell.square}
          isInteractive={!disabled}
          isTabletop={viewMode === 'tabletop'}
          reducedMotion={reducedMotion}
          kingPlayerName={cell.type === 'k' ? playerNames[cell.color] : undefined}
          moveAnim={moveAnimsRef.current.get(cell.square)}
          onSelect={onSquareClick}
        />
      ))}

      {/* True 3D VFX Layer */}
      <Vfx3DLayer
        sim={vfxSimRef.current}
        onShakeChange={(s) => {
          shakeRef.current = s;
        }}
      />
    </>
  );
}
