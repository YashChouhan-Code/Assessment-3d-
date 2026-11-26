import { ContactShadows, Environment, Lightformer, useProgress } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Loader2, RotateCcw } from 'lucide-react';
import { Component, type ReactNode, Suspense, useCallback, useRef } from 'react';
import type * as THREE from 'three';
import { useConfiguratorStore } from '../../store/configuratorStore';
import type { CameraViewPreset } from '../../types/configuration';
import { CameraRig } from '../controls/CameraRig';
import { TentAssembly } from './TentAssembly';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class CanvasErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Failed to render 3D canopy model.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center">
          <p className="text-sm font-semibold text-rose-600">3D Viewport Error</p>
          <p className="mt-1 max-w-md text-xs text-slate-600">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const VIEW_BUTTONS: Array<{ id: CameraViewPreset; label: string }> = [
  { id: 'perspective', label: '3D' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
];

export function CanopyViewport3D() {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraPreset = useConfiguratorStore((s) => s.cameraPreset);
  const setCameraPreset = useConfiguratorStore((s) => s.setCameraPreset);
  const triggerCameraReset = useConfiguratorStore((s) => s.triggerCameraReset);
  const registerScreenshotCapturers = useConfiguratorStore((s) => s.registerScreenshotCapturers);

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      glCanvasRef.current = gl.domElement;
      registerScreenshotCapturers({
        capture3D: () => {
          try {
            return glCanvasRef.current?.toDataURL('image/png') ?? null;
          } catch {
            return null;
          }
        },
      });
    },
    [registerScreenshotCapturers]
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200/80">
      <CanvasErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [4.2, 2.7, 5.1], fov: 42, near: 0.1, far: 100 }}
          gl={{ preserveDrawingBuffer: true, antialias: true, toneMappingExposure: 1.05 }}
          onCreated={handleCreated}
        >
          <color attach="background" args={['#f1f5f9']} />
          <fog attach="fog" args={['#f1f5f9', 14, 30]} />

          {/* Studio Lighting */}
          <ambientLight intensity={0.45} />
          <directionalLight
            position={[6, 9, 7]}
            intensity={1.35}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-near={1}
            shadow-camera-far={25}
            shadow-camera-left={-4.5}
            shadow-camera-right={4.5}
            shadow-camera-top={4.5}
            shadow-camera-bottom={-4.5}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-5, 4, -5]} intensity={0.45} color="#e2e8f0" />

          {/* Self-contained procedural studio IBL environment (no external HDR network dependency) */}
          <Environment resolution={256}>
            <group rotation={[-Math.PI / 3, 0, 1]}>
              <Lightformer
                form="rect"
                intensity={2.2}
                position={[0, 5, -9]}
                scale={[10, 5, 1]}
                color="#ffffff"
              />
              <Lightformer
                form="rect"
                intensity={1.2}
                position={[-6, 2, 2]}
                scale={[8, 4, 1]}
                rotation={[0, Math.PI / 2, 0]}
                color="#f8fafc"
              />
              <Lightformer
                form="rect"
                intensity={1.2}
                position={[6, 2, 2]}
                scale={[8, 4, 1]}
                rotation={[0, -Math.PI / 2, 0]}
                color="#f8fafc"
              />
              <Lightformer
                form="ring"
                intensity={0.9}
                position={[0, 8, 0]}
                scale={6}
                rotation={[Math.PI / 2, 0, 0]}
                color="#ffffff"
              />
            </group>
          </Environment>

          <Suspense fallback={null}>
            <TentAssembly />
          </Suspense>

          {/* Subtle studio floor + contact shadow */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
            <circleGeometry args={[12, 64]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.95} metalness={0} />
          </mesh>
          <ContactShadows
            position={[0, 0.001, 0]}
            opacity={0.38}
            scale={9}
            blur={2.1}
            far={4.5}
          />

          <CameraRig />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Subtle Suspense Loading Overlay */}
      <SuspenseOverlay />

      {/* Camera Presets Bar */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 px-2 py-1.5 shadow-md backdrop-blur">
        {VIEW_BUTTONS.map((btn) => {
          const active = cameraPreset === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setCameraPreset(btn.id)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
        <div className="mx-1 h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={triggerCameraReset}
          title="Reset camera view"
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      {/* Interaction Hint */}
      <div className="pointer-events-none absolute left-3 top-3 hidden rounded-md border border-slate-200/80 bg-white/85 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur sm:block">
        Drag to orbit · Scroll to zoom · Right-drag to pan
      </div>
    </div>
  );
}

function SuspenseOverlay() {
  const { active, progress } = useProgress();
  if (!active) {
    return (
      <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/85 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span>WebGL Live 3D</span>
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-100/75 backdrop-blur-xs">
      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      <p className="mt-2 text-xs font-semibold text-slate-700">
        Loading 3D Canopy Model… {Math.round(progress)}%
      </p>
    </div>
  );
}
