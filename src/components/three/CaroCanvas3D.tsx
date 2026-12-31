import { Canvas } from '@react-three/fiber';
import { CaroScene3D, type CaroScene3DProps } from './CaroScene3D';

export default function CaroCanvas3D(props: CaroScene3DProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: [0, 14.2, 9.2], fov: 42, near: 0.1, far: 100 }}
    >
      <CaroScene3D {...props} />
    </Canvas>
  );
}
