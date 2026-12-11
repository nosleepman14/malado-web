'use client';

import {
  Center,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  Component,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';
import {
  createEngravingTexture,
  type EngravingFont,
  getLeatherBumpTexture,
} from '@/lib/atelier/materials';

useGLTF.setDecoderPath('/draco/');

export interface Watch3DProps {
  dialColor: string;
  caseColor: string;
  strapColor: string;
  strapType: 'leather' | 'metal';
  engravingText?: string;
  engravingFont?: EngravingFont;
  viewSide?: 'front' | 'back';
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
  engravingText = '',
  engravingFont = 'serif',
  caseColor,
  viewSide = 'front',
  autoRotate = true,
}: {
  url: string;
  engravingText?: string;
  engravingFont?: EngravingFont;
  caseColor: string;
  viewSide?: 'front' | 'back';
  autoRotate?: boolean;
}) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  const engravingTex = useMemo(
    () =>
      createEngravingTexture({
        text: engravingText,
        font: engravingFont,
        bgColor: caseColor,
        textColor: '#16120e',
        subtitle: 'GRAVURE PERSONNALISÉE',
      }),
    [engravingText, engravingFont, caseColor],
  );

  useEffect(() => {
    return () => {
      engravingTex?.dispose();
    };
  }, [engravingTex]);

  useEffect(() => {
    if (!engravingTex) return;
    clonedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.name.toLowerCase().includes('caseback_engrave')) {
          mesh.material = new THREE.MeshStandardMaterial({
            map: engravingTex,
            metalness: 0.72,
            roughness: 0.28,
          });
        }
      }
    });
  }, [clonedScene, engravingTex]);

  useFrame((_state, delta) => {
    if (!groupRef.current) return;
    if (autoRotate) {
      groupRef.current.rotation.y += delta * 0.25;
    } else {
      const targetY = viewSide === 'back' ? Math.PI : -0.35;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetY,
        Math.min(1, delta * 6),
      );
    }
  });

  return (
    <group ref={groupRef}>
      <Center>
        <primitive object={clonedScene} />
      </Center>
    </group>
  );
}

function WatchModel({
  dialColor,
  caseColor,
  strapColor,
  strapType,
  engravingText = '',
  engravingFont = 'serif',
  viewSide = 'front',
  autoRotate = true,
}: Watch3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const secondHandRef = useRef<THREE.Mesh>(null);
  const minuteHandRef = useRef<THREE.Mesh>(null);
  const hourHandRef = useRef<THREE.Mesh>(null);

  const leatherBump = useMemo(
    () => (strapType === 'leather' ? getLeatherBumpTexture('graine') : null),
    [strapType],
  );

  const engravingTexture = useMemo(() => {
    const isDarkMetal =
      caseColor.toLowerCase() === '#23201e' ||
      caseColor.toLowerCase() === '#14110f';
    return createEngravingTexture({
      text: engravingText,
      font: engravingFont,
      bgColor: caseColor,
      textColor: isDarkMetal ? '#e7c67e' : '#181410',
      subtitle: 'ACIER INOXYDABLE · DAKAR',
    });
  }, [engravingText, engravingFont, caseColor]);

  useEffect(() => {
    return () => {
      engravingTexture?.dispose();
    };
  }, [engravingTexture]);

  useFrame((state, delta) => {
    if (rootRef.current) {
      if (autoRotate) {
        rootRef.current.rotation.y += delta * 0.24;
      } else {
        const targetY = viewSide === 'back' ? Math.PI : -0.32;
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          targetY,
          Math.min(1, delta * 6),
        );
      }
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

  const strapMetalness = strapType === 'metal' ? 0.88 : 0.08;
  const strapRoughness = strapType === 'metal' ? 0.24 : 0.74;

  return (
    <group ref={rootRef} rotation={[0.2, -0.32, 0]}>
      {/* Case Body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.14, 1.16, 0.3, 64]} />
        <meshStandardMaterial
          color={caseColor}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Bezel Ring (XY plane facing +Z around the dial perimeter) */}
      <mesh position={[0, 0, 0.155]} castShadow>
        <torusGeometry args={[1.07, 0.065, 24, 64]} />
        <meshStandardMaterial
          color={caseColor}
          metalness={0.92}
          roughness={0.16}
        />
      </mesh>

      {/* Dial Face (proud of case body so dial colors are clearly visible) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.156]} receiveShadow>
        <cylinderGeometry args={[1.02, 1.02, 0.024, 64]} />
        <meshStandardMaterial
          color={dialColor}
          metalness={0.22}
          roughness={0.42}
        />
      </mesh>

      {/* Caseback Metallic Plate with Live Engraving (-Z side) */}
      <mesh
        position={[0, 0, -0.154]}
        rotation={[0, Math.PI, 0]}
        receiveShadow
      >
        <circleGeometry args={[0.98, 64]} />
        <meshStandardMaterial
          map={engravingTexture ?? undefined}
          color={engravingTexture ? '#ffffff' : caseColor}
          metalness={0.78}
          roughness={0.26}
        />
      </mesh>

      {/* Caseback Outer Ring */}
      <mesh position={[0, 0, -0.152]} rotation={[0, Math.PI, 0]}>
        <torusGeometry args={[1.04, 0.04, 16, 64]} />
        <meshStandardMaterial
          color={caseColor}
          metalness={0.9}
          roughness={0.22}
        />
      </mesh>

      {/* Hour Markers */}
      {Array.from({ length: 12 }).map((_, index) => {
        const angle = (index / 12) * Math.PI * 2;
        const radius = 0.84;
        const isCardinal = index % 3 === 0;
        return (
          <mesh
            key={index}
            position={[Math.sin(angle) * radius, Math.cos(angle) * radius, 0.175]}
            rotation={[0, 0, -angle]}
          >
            <boxGeometry
              args={[isCardinal ? 0.055 : 0.028, isCardinal ? 0.15 : 0.1, 0.015]}
            />
            <meshStandardMaterial
              color="#e7c67e"
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>
        );
      })}

      {/* Center Pinion */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.188]}>
        <cylinderGeometry args={[0.065, 0.065, 0.04, 24]} />
        <meshStandardMaterial color="#e7c67e" metalness={0.95} roughness={0.15} />
      </mesh>

      {/* Hour Hand (offset from center for realistic watch pivot) */}
      <mesh ref={hourHandRef} position={[0, 0, 0.186]}>
        <boxGeometry args={[0.055, 0.5, 0.012]} />
        <meshStandardMaterial color="#f6f2eb" metalness={0.7} roughness={0.22} />
      </mesh>

      {/* Minute Hand */}
      <mesh ref={minuteHandRef} position={[0, 0, 0.194]}>
        <boxGeometry args={[0.036, 0.72, 0.012]} />
        <meshStandardMaterial color="#f6f2eb" metalness={0.7} roughness={0.22} />
      </mesh>

      {/* Second Hand */}
      <mesh ref={secondHandRef} position={[0, 0, 0.202]}>
        <boxGeometry args={[0.014, 0.82, 0.008]} />
        <meshStandardMaterial color="#b85d3b" metalness={0.45} roughness={0.35} />
      </mesh>

      {/* Crown */}
      <mesh
        position={[1.22, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[0.11, 0.11, 0.18, 24]} />
        <meshStandardMaterial color={caseColor} metalness={0.92} roughness={0.18} />
      </mesh>

      {/* Lugs */}
      {[
        [-0.5, 1.15],
        [0.5, 1.15],
        [-0.5, -1.15],
        [0.5, -1.15],
      ].map(([x, y], idx) => (
        <mesh key={idx} position={[x, y, 0]} castShadow>
          <boxGeometry args={[0.18, 0.34, 0.22]} />
          <meshStandardMaterial color={caseColor} metalness={0.9} roughness={0.2} />
        </mesh>
      ))}

      {/* Top & Bottom Straps */}
      <mesh position={[0, 1.78, -0.03]} rotation={[0.1, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.84, 1.25, 0.12]} />
        <meshStandardMaterial
          color={strapColor}
          bumpMap={leatherBump ?? undefined}
          bumpScale={leatherBump ? 0.018 : 0}
          metalness={strapMetalness}
          roughness={strapRoughness}
        />
      </mesh>
      <mesh position={[0, -1.78, -0.03]} rotation={[-0.1, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.84, 1.25, 0.12]} />
        <meshStandardMaterial
          color={strapColor}
          bumpMap={leatherBump ?? undefined}
          bumpScale={leatherBump ? 0.018 : 0}
          metalness={strapMetalness}
          roughness={strapRoughness}
        />
      </mesh>
    </group>
  );
}

export function Watch3D(props: Watch3DProps) {
  const { model3dUrl, ...watchProps } = props;
  const fallbackWatch = <WatchModel {...watchProps} />;

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.25, 5.1], fov: 38 }}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 5]} intensity={1.7} castShadow />
      <directionalLight position={[-4, -3, 3]} intensity={0.75} color="#e7c67e" />
      <directionalLight position={[0, 2, -5]} intensity={1.1} color="#fff7e8" />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#fff7e8"
          scale={[6, 4, 1]}
          position={[3, 4, 4]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#d4a853"
          scale={[5, 3, 1]}
          position={[-4, 1, 3]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#ffffff"
          scale={[6, 4, 1]}
          position={[0, 2, -5]}
          target={[0, 0, 0]}
        />
      </Environment>

      <Suspense fallback={fallbackWatch}>
        {model3dUrl ? (
          <Model3dErrorBoundary fallback={fallbackWatch}>
            <UploadedGltfModel
              url={model3dUrl}
              engravingText={props.engravingText}
              engravingFont={props.engravingFont}
              caseColor={props.caseColor}
              viewSide={props.viewSide}
              autoRotate={props.autoRotate}
            />
          </Model3dErrorBoundary>
        ) : (
          fallbackWatch
        )}
      </Suspense>

      <ContactShadows
        position={[0, -2.55, 0]}
        opacity={0.42}
        scale={7}
        blur={2.2}
        far={4}
      />

      <OrbitControls
        enablePan={false}
        minDistance={3.2}
        maxDistance={7.5}
        enableDamping
      />
    </Canvas>
  );
}
