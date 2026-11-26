import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useConfiguratorStore } from '../../store/configuratorStore';
import type { CameraViewPreset } from '../../types/configuration';

const CAMERA_PRESETS: Record<
  CameraViewPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  perspective: { pos: [4.2, 2.7, 5.1], target: [0, 1.45, 0] },
  front: { pos: [0, 1.7, 5.8], target: [0, 1.45, 0] },
  back: { pos: [0, 1.7, -5.8], target: [0, 1.45, 0] },
  left: { pos: [-5.8, 1.7, 0], target: [0, 1.45, 0] },
  right: { pos: [5.8, 1.7, 0], target: [0, 1.45, 0] },
  top: { pos: [0, 6.8, 0.15], target: [0, 1.3, 0] },
};

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const cameraPreset = useConfiguratorStore((s) => s.cameraPreset);
  const cameraResetNonce = useConfiguratorStore((s) => s.cameraResetNonce);
  const size = useConfiguratorStore((s) => s.variant.size);

  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.perspective.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.perspective.target));
  const animating = useRef(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset] ?? CAMERA_PRESETS.perspective;
    const distanceFactor = size === '10x10' ? 1.12 : size === '8x8' ? 0.96 : 0.72;
    desiredPos.current.set(
      preset.pos[0] * distanceFactor,
      preset.pos[1] * (size === '5x5' || size === '6.5x6.5' ? 0.85 : 1),
      preset.pos[2] * distanceFactor
    );
    desiredTarget.current.set(
      preset.target[0],
      preset.target[1] * (size === '5x5' || size === '6.5x6.5' ? 0.8 : 1),
      preset.target[2]
    );
    animating.current = true;
  }, [cameraPreset, cameraResetNonce, size]);

  useFrame((_, delta) => {
    if (!animating.current || !controlsRef.current) return;
    const step = 1 - Math.exp(-7 * delta);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.02 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.02
    ) {
      animating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan
      enableZoom
      minDistance={2.1}
      maxDistance={12}
      maxPolarAngle={Math.PI / 2 - 0.03}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}
