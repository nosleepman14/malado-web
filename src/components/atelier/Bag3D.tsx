'use client';

import {
  Center,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  RoundedBox,
  useGLTF,
} from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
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
  createBagMonogramTexture,
  type EngravingFont,
  getLeatherBumpTexture,
  type LeatherGrain,
  type MonogramFinish,
} from '@/lib/atelier/materials';

useGLTF.setDecoderPath('/draco/');

export type BagCameraPreset = 'hero' | 'detail' | 'clasp' | 'monogram';

export interface Bag3DProps {
  bodyColor: string;
  flapColor: string;
  hardwareColor: string;
  stitchColor: string;
  leatherGrain: LeatherGrain;
  monogramText?: string;
  monogramFont?: EngravingFont;
  monogramFinish?: MonogramFinish;
  cameraPreset?: BagCameraPreset;
  autoRotate?: boolean;
  model3dUrl?: string | null;
}

const CAMERA_TARGETS: Record<
  BagCameraPreset,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  hero: { pos: [0.4, 0.55, 4.9], look: [0, 0.1, 0] },
  detail: { pos: [1.5, 0.2, 2.8], look: [0.2, -0.1, 0.4] },
  clasp: { pos: [0, 0.25, 2.7], look: [0, 0.15, 0.65] },
  monogram: { pos: [0, 0.85, 2.5], look: [0, 0.65, 0.58] },
};

class BagErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function CameraRig({
  preset,
  autoRotate,
}: {
  preset: BagCameraPreset;
  autoRotate: boolean;
}) {
  const { camera } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((_state, delta) => {
    if (autoRotate) return;
    const cfg = CAMERA_TARGETS[preset];
    desiredPos.set(...cfg.pos);
    camera.position.lerp(desiredPos, Math.min(1, delta * 4.5));
    camera.lookAt(...cfg.look);
  });

  return null;
}

function UploadedBagGltf({
  url,
  bodyColor,
  flapColor,
  hardwareColor,
  stitchColor,
  leatherGrain,
  monogramText = '',
  monogramFont = 'serif',
  monogramFinish = 'gold',
  autoRotate = true,
}: Bag3DProps & { url: string }) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  const leatherBump = useMemo(
    () => getLeatherBumpTexture(leatherGrain),
    [leatherGrain],
  );

  const monogramTex = useMemo(
    () =>
      createBagMonogramTexture({
        text: monogramText,
        font: monogramFont,
        leatherColor: bodyColor,
        finish: monogramFinish,
      }),
    [monogramText, monogramFont, bodyColor, monogramFinish],
  );

  useEffect(() => {
    return () => {
      monogramTex?.dispose();
    };
  }, [monogramTex]);

  useEffect(() => {
    const roughness =
      leatherGrain === 'lisse'
        ? 0.36
        : leatherGrain === 'croco'
          ? 0.42
          : leatherGrain === 'wax'
            ? 0.78
            : 0.62;

    clonedScene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const name = mesh.name.toLowerCase();

      if (name.includes('monogram_zone') && monogramTex) {
        mesh.material = new THREE.MeshStandardMaterial({
          map: monogramTex,
          roughness: 0.45,
          metalness: monogramFinish === 'blind' ? 0.05 : 0.35,
        });
      } else if (name.includes('hardware_metal')) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: hardwareColor,
          metalness: 0.92,
          roughness: 0.18,
        });
      } else if (name.includes('stitching')) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: stitchColor,
          roughness: 0.85,
          metalness: 0.02,
        });
      } else if (name.includes('flap_leather') || name.includes('strap')) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: flapColor,
          bumpMap: leatherBump ?? undefined,
          bumpScale: 0.022,
          roughness,
          metalness: 0.08,
        });
      } else if (name.includes('body_leather')) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: bodyColor,
          bumpMap: leatherBump ?? undefined,
          bumpScale: 0.024,
          roughness,
          metalness: 0.08,
        });
      }
    });
  }, [
    clonedScene,
    bodyColor,
    flapColor,
    hardwareColor,
    stitchColor,
    leatherGrain,
    leatherBump,
    monogramTex,
    monogramFinish,
  ]);

  useFrame((_state, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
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

function ProceduralBagModel({
  bodyColor,
  flapColor,
  hardwareColor,
  stitchColor,
  leatherGrain,
  monogramText = '',
  monogramFont = 'serif',
  monogramFinish = 'gold',
  autoRotate = true,
}: Bag3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leatherBump = useMemo(
    () => getLeatherBumpTexture(leatherGrain),
    [leatherGrain],
  );

  const monogramTex = useMemo(
    () =>
      createBagMonogramTexture({
        text: monogramText,
        font: monogramFont,
        leatherColor: flapColor,
        finish: monogramFinish,
      }),
    [monogramText, monogramFont, flapColor, monogramFinish],
  );

  useEffect(() => {
    return () => {
      monogramTex?.dispose();
    };
  }, [monogramTex]);

  useFrame((_state, delta) => {
    if (autoRotate && rootRef.current) {
      rootRef.current.rotation.y += delta * 0.22;
    }
  });

  const roughness =
    leatherGrain === 'lisse'
      ? 0.36
      : leatherGrain === 'croco'
        ? 0.42
        : leatherGrain === 'wax'
          ? 0.78
          : 0.62;

  return (
    <group ref={rootRef} rotation={[0.08, -0.35, 0]} position={[0, -0.15, 0]}>
      {/* Main Bag Body */}
      <RoundedBox
        args={[2.2, 1.65, 0.92]}
        radius={0.14}
        smoothness={6}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={bodyColor}
          bumpMap={leatherBump ?? undefined}
          bumpScale={0.025}
          roughness={roughness}
          metalness={0.08}
        />
      </RoundedBox>

      {/* Top Front Flap */}
      <RoundedBox
        args={[2.16, 0.92, 0.14]}
        radius={0.09}
        smoothness={5}
        position={[0, 0.34, 0.44]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={flapColor}
          bumpMap={leatherBump ?? undefined}
          bumpScale={0.022}
          roughness={roughness}
          metalness={0.08}
        />
      </RoundedBox>

      {/* Contrast Stitching Trim */}
      <mesh position={[0, -0.09, 0.515]}>
        <boxGeometry args={[2.0, 0.024, 0.015]} />
        <meshStandardMaterial color={stitchColor} roughness={0.85} />
      </mesh>
      <mesh position={[-1.02, 0.34, 0.515]}>
        <boxGeometry args={[0.024, 0.82, 0.015]} />
        <meshStandardMaterial color={stitchColor} roughness={0.85} />
      </mesh>
      <mesh position={[1.02, 0.34, 0.515]}>
        <boxGeometry args={[0.024, 0.82, 0.015]} />
        <meshStandardMaterial color={stitchColor} roughness={0.85} />
      </mesh>

      {/* Hot-Stamped Monogram Patch */}
      <mesh position={[0, 0.54, 0.516]}>
        <planeGeometry args={[0.88, 0.32]} />
        <meshStandardMaterial
          map={monogramTex ?? undefined}
          color={monogramTex ? '#ffffff' : flapColor}
          roughness={0.44}
          metalness={monogramFinish === 'blind' ? 0.06 : 0.32}
        />
      </mesh>

      {/* Metallic Turn-Lock Clasp */}
      <RoundedBox
        args={[0.34, 0.24, 0.08]}
        radius={0.03}
        smoothness={4}
        position={[0, 0.04, 0.52]}
        castShadow
      >
        <meshStandardMaterial
          color={hardwareColor}
          metalness={0.94}
          roughness={0.16}
        />
      </RoundedBox>
      <mesh position={[0, 0.04, 0.57]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.032, 0.14, 8, 16]} />
        <meshStandardMaterial
          color={hardwareColor}
          metalness={0.95}
          roughness={0.14}
        />
      </mesh>

      {/* Front & Back Arched Top Handles */}
      {[0.28, -0.28].map((zPos, idx) => (
        <mesh
          key={idx}
          position={[0, 0.84, zPos]}
          rotation={[0, 0, 0]}
          castShadow
        >
          <torusGeometry args={[0.56, 0.055, 16, 48, Math.PI]} />
          <meshStandardMaterial
            color={flapColor}
            bumpMap={leatherBump ?? undefined}
            bumpScale={0.02}
            roughness={roughness}
            metalness={0.08}
          />
        </mesh>
      ))}

      {/* Side Metallic D-Rings */}
      {[-1.13, 1.13].map((xPos, idx) => (
        <mesh
          key={idx}
          position={[xPos, 0.58, 0]}
          rotation={[0, Math.PI / 2, 0]}
          castShadow
        >
          <torusGeometry args={[0.1, 0.026, 12, 32]} />
          <meshStandardMaterial
            color={hardwareColor}
            metalness={0.94}
            roughness={0.18}
          />
        </mesh>
      ))}
    </group>
  );
}

export function Bag3D(props: Bag3DProps) {
  const { model3dUrl, cameraPreset = 'hero', autoRotate = true, ...bagProps } = props;
  const fallbackBag = <ProceduralBagModel {...bagProps} autoRotate={autoRotate} />;

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: CAMERA_TARGETS.hero.pos, fov: 38 }}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
    >
      <ambientLight intensity={0.48} />
      <directionalLight position={[4, 6, 5]} intensity={1.75} castShadow />
      <directionalLight position={[-4, 2, 3]} intensity={0.85} color="#e7c67e" />
      <directionalLight position={[0, 3, -5]} intensity={1.0} color="#fff7e8" />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.5}
          color="#fff7e8"
          scale={[6, 4, 1]}
          position={[3, 4, 4]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#d4a853"
          scale={[5, 3, 1]}
          position={[-4, 1, 3]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#ffffff"
          scale={[6, 4, 1]}
          position={[0, 2, -5]}
          target={[0, 0, 0]}
        />
      </Environment>

      <CameraRig preset={cameraPreset} autoRotate={autoRotate} />

      <Suspense fallback={fallbackBag}>
        {model3dUrl ? (
          <BagErrorBoundary fallback={fallbackBag}>
            <UploadedBagGltf
              {...bagProps}
              url={model3dUrl}
              autoRotate={autoRotate}
            />
          </BagErrorBoundary>
        ) : (
          fallbackBag
        )}
      </Suspense>

      <ContactShadows
        position={[0, -1.05, 0]}
        opacity={0.44}
        scale={7}
        blur={2.4}
        far={3.5}
      />

      <OrbitControls
        enablePan={false}
        minDistance={2.2}
        maxDistance={7.5}
        enableDamping
      />
    </Canvas>
  );
}
