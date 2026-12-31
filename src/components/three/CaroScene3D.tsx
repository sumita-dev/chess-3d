import { useEffect, useMemo, useRef, useState } from 'react';
import { Html, OrbitControls } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  getCaroStarPoints,
  type CaroBoardSize,
  type CaroCoord,
  type CaroMark,
  type CaroMoveRecord,
} from '../../engine/caroGame';
import type { ChessTheme } from '../../themes/chessThemes';
import {
  CARO_BOARD_WORLD_SPAN,
  caroCellToWorld3D,
  getCaroCellSize,
  worldToCaroCell,
} from '../../vfx/caro3dCoords';
import { Vfx3DSimulation } from '../../vfx/vfx3dSimulation';
import { CaroPiece3D } from './CaroPiece3D';
import { Vfx3DLayer } from './Vfx3DLayer';

export interface CaroScene3DProps {
  board: (CaroMark | null)[][];
  boardSize: CaroBoardSize;
  turn: CaroMark;
  theme: ChessTheme;
  freeCameraOrbit: boolean;
  lastMove: CaroMoveRecord | null;
  winningLine: CaroCoord[];
  disabled: boolean;
  reducedMotion: boolean;
  lastMoveEventSeq: number;
  resetCameraSeq: number;
  isFullscreen?: boolean;
  onCellClick: (row: number, col: number) => void;
}

export function CaroScene3D({
  board,
  boardSize,
  turn,
  theme,
  freeCameraOrbit,
  lastMove,
  winningLine,
  disabled,
  reducedMotion,
  lastMoveEventSeq,
  resetCameraSeq,
  isFullscreen = false,
  onCellClick,
}: CaroScene3DProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const vfxSimRef = useRef<Vfx3DSimulation>(new Vfx3DSimulation({ reducedMotion }));
  const shakeRef = useRef(0);
  const lastEmittedSeqRef = useRef(0);
  const cameraAnimatingRef = useRef(false);
  const desiredCamPosRef = useRef(new THREE.Vector3(0, 14.2, 9.2));
  const [hoverCell, setHoverCell] = useState<CaroCoord | null>(null);

  const cellSize = getCaroCellSize(boardSize);
  const halfSpan = CARO_BOARD_WORLD_SPAN / 2;

  useEffect(() => {
    vfxSimRef.current.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (isFullscreen) {
      desiredCamPosRef.current.set(0, 12.2, 7.6);
    } else {
      desiredCamPosRef.current.set(0, 14.2, 9.2);
    }
    cameraAnimatingRef.current = true;
  }, [resetCameraSeq, freeCameraOrbit, isFullscreen]);

  // Trigger 3D VFX on move / open-four / win
  useEffect(() => {
    if (lastMoveEventSeq === 0) {
      lastEmittedSeqRef.current = 0;
      vfxSimRef.current.clear();
      return;
    }
    if (!lastMove || lastMoveEventSeq === lastEmittedSeqRef.current) return;
    lastEmittedSeqRef.current = lastMoveEventSeq;

    const pos = caroCellToWorld3D(lastMove.row, lastMove.col, boardSize, 0.16);
    vfxSimRef.current.emitCaroMove(pos, lastMove.mark, lastMove.isOpenFour, theme);

    if (lastMove.isWin && winningLine.length >= 2) {
      const pts = winningLine.map((c) => caroCellToWorld3D(c.row, c.col, boardSize, 0.25));
      vfxSimRef.current.emitCaroWin(pts, theme);
    }
  }, [lastMoveEventSeq, lastMove, boardSize, winningLine, theme]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);

    if (cameraAnimatingRef.current) {
      camera.position.lerp(desiredCamPosRef.current, Math.min(1, dt * 5.2));
      if (controlsRef.current) {
        controlsRef.current.target.lerp(new THREE.Vector3(0, 0.1, 0), Math.min(1, dt * 6));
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
  });

  const gridLinesGeometry = useMemo(() => {
    const vertices: number[] = [];
    const y = 0.086;
    for (let i = 0; i <= boardSize; i++) {
      const offset = -halfSpan + i * cellSize;
      // Vertical line along Z
      vertices.push(offset, y, -halfSpan, offset, y, halfSpan);
      // Horizontal line along X
      vertices.push(-halfSpan, y, offset, halfSpan, y, offset);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    return geo;
  }, [boardSize, cellSize, halfSpan]);

  useEffect(() => {
    return () => {
      gridLinesGeometry.dispose();
    };
  }, [gridLinesGeometry]);

  const starPoints = useMemo(() => getCaroStarPoints(boardSize), [boardSize]);

  const winSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of winningLine) s.add(`${c.row}-${c.col}`);
    return s;
  }, [winningLine]);

  const pieces = useMemo(() => {
    const list: { row: number; col: number; mark: CaroMark }[] = [];
    for (let r = 0; r < boardSize; r++) {
      for (let c = 0; c < boardSize; c++) {
        const mark = board[r]?.[c];
        if (mark) list.push({ row: r, col: c, mark });
      }
    }
    return list;
  }, [board, boardSize]);

  const winBeam = useMemo(() => {
    if (winningLine.length < 2) return null;
    const p1 = caroCellToWorld3D(winningLine[0].row, winningLine[0].col, boardSize, 0.36);
    const p2 = caroCellToWorld3D(
      winningLine[winningLine.length - 1].row,
      winningLine[winningLine.length - 1].col,
      boardSize,
      0.36
    );
    const v1 = new THREE.Vector3(p1.x, p1.y, p1.z);
    const v2 = new THREE.Vector3(p2.x, p2.y, p2.z);
    const mid = v1.clone().add(v2).multiplyScalar(0.5);
    const dir = v2.clone().sub(v1);
    const length = dir.length() + cellSize * 0.45;
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.normalize()
    );
    return { mid, length, quat };
  }, [winningLine, boardSize, cellSize]);

  const edgeFiles = useMemo(
    () => [0, Math.floor(boardSize / 2), boardSize - 1],
    [boardSize]
  );

  const m = theme.materials3d;

  const handlePlanePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (disabled) {
      if (hoverCell) setHoverCell(null);
      return;
    }
    const cell = worldToCaroCell(e.point.x, e.point.z, boardSize);
    if (!cell || board[cell.row]?.[cell.col]) {
      setHoverCell(null);
      document.body.style.cursor = 'auto';
      return;
    }
    setHoverCell((prev) =>
      prev && prev.row === cell.row && prev.col === cell.col ? prev : cell
    );
    document.body.style.cursor = 'pointer';
  };

  const handlePlaneClick = (e: ThreeEvent<MouseEvent>) => {
    if (disabled) return;
    e.stopPropagation();
    const cell = worldToCaroCell(e.point.x, e.point.z, boardSize);
    if (!cell) return;
    if (board[cell.row]?.[cell.col]) return;
    onCellClick(cell.row, cell.col);
  };

  return (
    <>
      <color attach="background" args={[m.fogColor]} />
      <fog attach="fog" args={[m.fogColor, 20, 42]} />

      {/* Museum 3-point lighting */}
      <ambientLight intensity={0.68} />
      <hemisphereLight args={['#ffffff', m.floorColor, 0.72]} />
      <directionalLight
        position={[7.5, 16, 8.5]}
        intensity={1.7}
        color={m.keyLightColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0002}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-8, 9, -8]} intensity={0.85} color={m.rimLightColor} />
      <pointLight position={[0, 5.5, 0]} intensity={0.5} color={theme.vfx.palette.primary} distance={18} />

      <OrbitControls
        ref={controlsRef}
        enabled={freeCameraOrbit}
        enableRotate={freeCameraOrbit}
        enableZoom={freeCameraOrbit}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={7.5}
        maxDistance={28}
        maxPolarAngle={Math.PI * 0.45}
        onStart={() => {
          if (freeCameraOrbit) {
            cameraAnimatingRef.current = false;
          }
        }}
      />

      {/* Matte gallery floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.48, 0]} receiveShadow>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial color={m.floorColor} roughness={0.92} metalness={0.08} />
      </mesh>

      {/* Ornate beveled Renaissance frame */}
      <mesh position={[0, -0.22, 0]} receiveShadow castShadow>
        <boxGeometry args={[11.6, 0.48, 11.6]} />
        <meshStandardMaterial
          color={m.frame}
          metalness={m.frameMetalness}
          roughness={m.frameRoughness}
        />
      </mesh>

      {/* Main playable surface slab */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[10.75, 0.08, 10.75]} />
        <meshStandardMaterial
          color={m.lightTile}
          roughness={Math.max(0.24, m.tileRoughness)}
          metalness={0.06}
        />
      </mesh>

      {/* Invisible hit plane for exact raycast picking */}
      <mesh
        position={[0, 0.09, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handlePlanePointerMove}
        onPointerOut={() => {
          setHoverCell(null);
          document.body.style.cursor = 'auto';
        }}
        onClick={handlePlaneClick}
      >
        <planeGeometry args={[CARO_BOARD_WORLD_SPAN, CARO_BOARD_WORLD_SPAN]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Etched grid lines */}
      <lineSegments geometry={gridLinesGeometry}>
        <lineBasicMaterial color={m.darkTile} transparent opacity={0.72} />
      </lineSegments>

      {/* Metallic star-point studs */}
      {starPoints.map((pt) => {
        const w = caroCellToWorld3D(pt.row, pt.col, boardSize, 0.085);
        return (
          <mesh key={`star-${pt.row}-${pt.col}`} position={[w.x, w.y, w.z]}>
            <cylinderGeometry args={[cellSize * 0.1, cellSize * 0.1, 0.012, 16]} />
            <meshStandardMaterial
              color={m.darkTile}
              roughness={0.35}
              metalness={0.45}
            />
          </mesh>
        );
      })}

      {/* Hover indicator */}
      {hoverCell && !disabled && (() => {
        const hw = caroCellToWorld3D(hoverCell.row, hoverCell.col, boardSize, 0.098);
        return (
          <mesh position={[hw.x, hw.y, hw.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[cellSize * 0.28, cellSize * 0.44, 24]} />
            <meshBasicMaterial
              color={turn === 'X' ? '#ef4444' : '#38bdf8'}
              transparent
              opacity={0.72}
              depthWrite={false}
            />
          </mesh>
        );
      })()}

      {/* Last-move glowing marker */}
      {lastMove && (() => {
        const lw = caroCellToWorld3D(lastMove.row, lastMove.col, boardSize, 0.095);
        return (
          <mesh position={[lw.x, lw.y, lw.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[cellSize * 0.44, cellSize * 0.54, 28]} />
            <meshBasicMaterial
              color={theme.ui.accent}
              transparent
              opacity={0.9}
              depthWrite={false}
            />
          </mesh>
        );
      })()}

      {/* Sculpted 3D X and O pieces */}
      {pieces.map((p) => {
        const pos = caroCellToWorld3D(p.row, p.col, boardSize, 0.08);
        const isLast = lastMove?.row === p.row && lastMove?.col === p.col;
        const isWinning = winSet.has(`${p.row}-${p.col}`);
        return (
          <CaroPiece3D
            key={`${p.row}-${p.col}-${p.mark}`}
            mark={p.mark}
            position={pos}
            cellSize={cellSize}
            theme={theme}
            isLastMove={isLast}
            isWinning={isWinning}
            reducedMotion={reducedMotion}
          />
        );
      })}

      {/* Golden winning line connecting beam */}
      {winBeam && (
        <mesh position={winBeam.mid} quaternion={winBeam.quat}>
          <cylinderGeometry args={[cellSize * 0.09, cellSize * 0.09, winBeam.length, 14]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Subtle corner coordinate anchors */}
      {edgeFiles.map((col) => {
        const w = caroCellToWorld3D(boardSize - 1, col, boardSize, 0.09);
        return (
          <Html
            key={`cf-${col}`}
            position={[w.x, w.y, halfSpan + 0.34]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <span
              className="text-[10px] font-black uppercase opacity-80"
              style={{ color: theme.ui.textPrimary }}
            >
              {String.fromCharCode(65 + col)}
            </span>
          </Html>
        );
      })}
      {edgeFiles.map((row) => {
        const w = caroCellToWorld3D(row, 0, boardSize, 0.09);
        return (
          <Html
            key={`cr-${row}`}
            position={[-halfSpan - 0.34, w.y, w.z]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <span
              className="text-[10px] font-black opacity-80"
              style={{ color: theme.ui.textPrimary }}
            >
              {boardSize - row}
            </span>
          </Html>
        );
      })}

      {/* 3D VFX Layer */}
      <Vfx3DLayer
        sim={vfxSimRef.current}
        onShakeChange={(s) => {
          shakeRef.current = s;
        }}
      />
    </>
  );
}
