import { Canvas } from '@react-three/fiber';
import { ChessScene3D, type ChessScene3DProps } from './ChessScene3D';

export default function ChessCanvas3D(props: ChessScene3DProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: [0, 11.4, 10.2], fov: 42, near: 0.1, far: 80 }}
    >
      <ChessScene3D {...props} />
    </Canvas>
  );
}
