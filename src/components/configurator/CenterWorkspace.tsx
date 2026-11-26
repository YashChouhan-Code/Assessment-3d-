import { Box, Columns2, PenTool } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { CanopyViewport3D } from '../../three/components/CanopyViewport3D';
import type { ViewportMode } from '../../types/configuration';
import { SurfaceEditor2D } from '../editor/SurfaceEditor2D';

const MODE_OPTIONS: Array<{ id: ViewportMode; label: string; icon: typeof Box }> = [
  { id: 'split', label: 'Split 3D + 2D', icon: Columns2 },
  { id: '3d', label: '3D Preview', icon: Box },
  { id: '2d', label: '2D Designer', icon: PenTool },
];

export function CenterWorkspace() {
  const viewportMode = useConfiguratorStore((s) => s.viewportMode);
  const setViewportMode = useConfiguratorStore((s) => s.setViewportMode);

  return (
    <section className="flex h-full min-h-[460px] flex-col overflow-hidden bg-slate-100">
      {/* Top Viewport Mode Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2">
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = viewportMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewportMode(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden text-[11px] font-medium text-slate-500 md:inline">
          Real-time 2D ↔ 3D Texture Sync
        </span>
      </div>

      {/* Main Canvas Area */}
      <div className="relative flex-1 overflow-hidden">
        {viewportMode === '3d' && (
          <div className="h-full w-full">
            <CanopyViewport3D />
          </div>
        )}

        {viewportMode === '2d' && (
          <div className="h-full w-full">
            <SurfaceEditor2D />
          </div>
        )}

        {viewportMode === 'split' && (
          <div className="grid h-full w-full grid-rows-[1.25fr_1fr] divide-y divide-slate-200">
            <div className="relative min-h-0">
              <CanopyViewport3D />
            </div>
            <div className="relative min-h-0">
              <SurfaceEditor2D />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
