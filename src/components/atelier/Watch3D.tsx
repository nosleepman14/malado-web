'use client';

import {
  Center,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Component, type ReactNode, Suspense, useRef } from 'react';
import type * as THREE from 'three';

export interface Watch3DProps {
  dialColor: string;
  caseColor: string;
  strapColor: string;
  strapType: 'leather' | 'metal';
  autoRotate?: boolean;
  model3dUrl?: string | null;
}

interface ModelErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class Model3dErrorBoundary extends Component<
  ModelErrorBoundaryProps,
  ModelErrorBoundaryState
> {
  constructor(props: ModelErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function UploadedGltfModel({
  url,
  autoRotate = true,
}: {
  url: string;
  autoRotate?: boolean;
}) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <group ref={groupRef}>
      <Center>
        <primitive object={gltf.scene} />
      </Center>
    </group>
  );
}

function WatchModel({
  dialColor,
  caseColor,
  strapColor,
  strapType,
  autoRotate = true,
}: Watch3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const secondHandRef = useRef<THREE.Mesh>(null);
  const minuteHandRef = useRef<THREE.Mesh>(null);
  const hourHandRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (autoRotate && rootRef.current) {
      rootRef.current.rotation.y += delta * 0.25;
    }
    const t = state.clock.getElapsedTime();
    if (secondHandRef.current) {
      secondHandRef.current.rotation.z = -t * ((Math.PI * 2) / 60);
    }
    if (minuteHandRef.current) {
      minuteHandRef.current.rotation.z = -t * ((Math.PI * 2) / 3600) - 0.8;
    }
    if (hourHandRef.current) {
      hourHandRef.current.rotation.z = -t * ((Math.PI * 2) / 43200) + 1.1;
    }
  });

  const strapMetalness = strapType === 'metal' ? 0.85 : 0.1;
  const strapRoughness = strapType === 'metal' ? 0.28 : 0.72;

  return (
    <group ref={rootRef} rotation={[0.28, -0.35, 0]}>
      {/* Case Bezel & Body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.15, 1.18, 0.34, 64]} />
        <meshStandardMaterial
          color={caseColor}
          metalness={0.88}
          roughness={0.22}
        />
      </mesh>

      {/* Bezel Inner Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.16]}>
        <torusGeometry args={[1.05, 0.06, 20, 64]} />
        <meshStandardMaterial
          color={caseColor}
          metalness={0.92}
          roughness={0.18}
        />
      </mesh>

      {/* Dial Face */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.13]}>
        <cylinderGeometry args={[1.02, 1.02, 0.04, 64]} />
        <meshStandardMaterial
          color={dialColor}
          metalness={0.28}
          roughness={0.38}
        />
      </mesh>

      {/* 12 Hour Markers */}
      {Array.from({ length: 12 }).map((_, idx) => {
        const angle = (idx / 12) * Math.PI * 2;
        const r = 0.86;
        const isQuarter = idx % 3 === 0;
        return (
          <mesh
            key={idx}
            position={[Math.sin(angle) * r, Math.cos(angle) * r, 0.165]}
            rotation={[0, 0, -angle]}
          >
            <boxGeometry
              args={[isQuarter ? 0.055 : 0.03, isQuarter ? 0.16 : 0.1, 0.02]}
            />
            <meshStandardMaterial
              color="#d4a853"
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>
        );
      })}

      {/* Center Cap */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.185]}>
        <cylinderGeometry args={[0.055, 0.055, 0.04, 24]} />
        <meshStandardMaterial
          color="#d4a853"
          metalness={0.95}
          roughness={0.18}
        />
      </mesh>

      {/* Hour Hand */}
      <mesh ref={hourHandRef} position={[0, 0, 0.178]}>
        <boxGeometry args={[0.045, 0.48, 0.015]} />
        <meshStandardMaterial
          color="#e7c67e"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Minute Hand */}
      <mesh ref={minuteHandRef} position={[0, 0, 0.184]}>
        <boxGeometry args={[0.032, 0.72, 0.014]} />
        <meshStandardMaterial
          color="#f6f2eb"
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>

      {/* Second Hand */}
      <mesh ref={secondHandRef} position={[0, 0, 0.19]}>
        <boxGeometry args={[0.014, 0.82, 0.01]} />
        <meshStandardMaterial
          color="#b85d3b"
          metalness={0.6}
          roughness={0.3}
        />
      </mesh>

      {/* Crown */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[1.22, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.14, 24]} />
        <meshStandardMaterial
          color={caseColor}
          metalness={0.9}
          roughness={0.22}
        />
      </mesh>

      {/* Top & Bottom Lugs */}
      {[-1, 1].map((ySign) => (
        <group key={ySign}>
          {[-0.42, 0.42].map((xPos) => (
            <mesh key={xPos} position={[xPos, ySign * 1.18, -0.02]}>
              <boxGeometry args={[0.16, 0.34, 0.2]} />
              <meshStandardMaterial
                color={caseColor}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Upper Strap */}
      <mesh position={[0, 1.92, -0.05]} rotation={[0.18, 0, 0]}>
        <boxGeometry args={[0.84, 1.35, 0.14]} />
        <meshStandardMaterial
          color={strapColor}
          metalness={strapMetalness}
          roughness={strapRoughness}
        />
      </mesh>

      {/* Lower Strap */}
      <mesh position={[0, -1.92, -0.05]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[0.84, 1.35, 0.14]} />
        <meshStandardMaterial
          color={strapColor}
          metalness={strapMetalness}
          roughness={strapRoughness}
        />
      </mesh>
    </group>
  );
}

export function Watch3D(props: Watch3DProps) {
  const trimmedModelUrl = props.model3dUrl?.trim() || null;
  const proceduralFallback = <WatchModel {...props} />;

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 5.4], fov: 38 }}
      gl={{ antialias: true, alpha: true }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 5]} intensity={1.35} />
      <directionalLight position={[-4, -3, 3]} intensity={0.45} />

      {trimmedModelUrl ? (
        <Model3dErrorBoundary fallback={proceduralFallback}>
          <Suspense fallback={proceduralFallback}>
            <UploadedGltfModel
              url={trimmedModelUrl}
              autoRotate={props.autoRotate}
            />
          </Suspense>
        </Model3dErrorBoundary>
      ) : (
        proceduralFallback
      )}

      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 5, 3]}
          scale={[8, 2, 1]}
          color="#fff4db"
        />
        <Lightformer
          form="ring"
          intensity={1.5}
          position={[-5, 2, 2]}
          scale={[4, 4, 1]}
          color="#d4a853"
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          position={[5, -3, 2]}
          scale={[6, 3, 1]}
          color="#f6f2eb"
        />
      </Environment>

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={3.6}
        maxDistance={8}
      />
    </Canvas>
  );
}
