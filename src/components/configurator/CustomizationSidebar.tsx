import {
  Check,
  Eye,
  EyeOff,
  Layers,
  Palette,
  Settings2,
  ShieldCheck,
  Tent,
  Wrench,
} from 'lucide-react';
import { getProductDefinition } from '../../features/product/productCatalog';
import { useConfiguratorStore } from '../../store/configuratorStore';
import type { ConfigurableTarget, PanelStyle, SectionId } from '../../types/configuration';
import type { FabricTypeId, FrameGradeId, TentSizeId } from '../../types/product';
import { ElementToolbar } from '../editor/ElementToolbar';

const TARGET_TABS: Array<{ id: ConfigurableTarget; label: string }> = [
  { id: 'roof', label: 'Roof' },
  { id: 'frontValance', label: 'Front Valance' },
  { id: 'leftPanel', label: 'Left Wall' },
  { id: 'rightPanel', label: 'Right Wall' },
  { id: 'backPanel', label: 'Back Wall' },
  { id: 'frame', label: 'Frame' },
];

export function CustomizationSidebar() {
  const productId = useConfiguratorStore((s) => s.productId);
  const variant = useConfiguratorStore((s) => s.variant);
  const sections = useConfiguratorStore((s) => s.sections);
  const frame = useConfiguratorStore((s) => s.frame);
  const activeTarget = useConfiguratorStore((s) => s.activeTarget);

  const setActiveTarget = useConfiguratorStore((s) => s.setActiveTarget);
  const setVariant = useConfiguratorStore((s) => s.setVariant);
  const setFrameConfig = useConfiguratorStore((s) => s.setFrameConfig);
  const setSectionColor = useConfiguratorStore((s) => s.setSectionColor);
  const setSectionVisibility = useConfiguratorStore((s) => s.setSectionVisibility);
  const setPanelStyle = useConfiguratorStore((s) => s.setPanelStyle);

  const product = getProductDefinition(productId);
  const activeSizeObj = product.sizes.find((s) => s.id === variant.size);

  return (
    <aside className="flex flex-col border-r border-slate-200 bg-white lg:h-full lg:overflow-hidden">
      {/* Product Variant & Material Quick Selectors */}
      <div className="border-b border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Tent className="h-4 w-4 text-slate-700" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Tent Specifications
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              Canopy Size Variant
            </label>
            <select
              value={variant.size}
              onChange={(e) => setVariant({ size: e.target.value as TentSizeId })}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 shadow-2xs focus:border-blue-500 focus:outline-none"
            >
              {product.sizes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            {activeSizeObj?.note && (
              <p className="mt-1 text-[10px] leading-tight text-slate-500">
                {activeSizeObj.note}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              Canopy Fabric Grade
            </label>
            <select
              value={variant.fabric}
              onChange={(e) => setVariant({ fabric: e.target.value as FabricTypeId })}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 shadow-2xs focus:border-blue-500 focus:outline-none"
            >
              {product.fabrics.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Section Navigation Pills */}
      <div className="border-b border-slate-200 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
          <Layers className="h-3.5 w-3.5" />
          <span>Customize Section</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {TARGET_TABS.map((tab) => {
            const isActive = activeTarget === tab.id;
            const dotColor =
              tab.id === 'frame' ? frame.color : sections[tab.id as SectionId].color;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTarget(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Section Controls */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTarget === 'frame' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-slate-700" />
                <h3 className="text-sm font-bold text-slate-900">Frame Hardware</h3>
              </div>
              <button
                type="button"
                onClick={() => setFrameConfig({ visible: !frame.visible })}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  frame.visible
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-100 text-slate-600'
                }`}
              >
                {frame.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                <span>{frame.visible ? 'Visible' : 'Hidden'}</span>
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Frame Structural Grade
              </label>
              <div className="space-y-2">
                {product.frameGrades.map((g) => {
                  const selected = frame.grade === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setFrameConfig({ grade: g.id as FrameGradeId })}
                      className={`w-full rounded-lg border p-2.5 text-left transition ${
                        selected
                          ? 'border-slate-900 bg-slate-900/5 ring-1 ring-slate-900'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                        <span>{g.label}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-slate-900" />}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">{g.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Surface Finish
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'powder-coated' as const, label: 'Powder-Coated' },
                  { id: 'brushed-aluminum' as const, label: 'Brushed Metal' },
                ].map((fin) => (
                  <button
                    key={fin.id}
                    type="button"
                    onClick={() => setFrameConfig({ finish: fin.id })}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium ${
                      frame.finish === fin.id
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {fin.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Frame Color</span>
                <span className="font-mono text-[11px] text-slate-500">
                  {frame.color.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {product.frameColors.map((sw) => {
                  const selected = frame.color.toUpperCase() === sw.hex.toUpperCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => setFrameConfig({ color: sw.hex })}
                      className={`relative h-7 w-7 rounded-full border transition ${
                        selected
                          ? 'scale-110 border-slate-900 ring-2 ring-slate-900/25'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
                <input
                  type="color"
                  title="Custom Frame Color"
                  value={frame.color}
                  onChange={(e) => setFrameConfig({ color: e.target.value })}
                  className="h-7 w-7 cursor-pointer rounded-full border border-slate-300 bg-white p-0.5"
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={frame.weightKit}
                  onChange={(e) => setFrameConfig({ weightKit: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-slate-900"
                />
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                    4pc Sandbag & Stake Weight Kit
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Adds weighted leg stabilizers around all 4 canopy corners for outdoor wind stability.
                  </p>
                </div>
              </label>
            </div>
          </div>
        ) : (
          <SectionControls sectionId={activeTarget} />
        )}
      </div>
    </aside>
  );

  function SectionControls({ sectionId }: { sectionId: SectionId }) {
    const sec = sections[sectionId];
    const def = product.surfaces[sectionId];

    return (
      <div className="space-y-5">
        {/* Header + Visibility / Wall Mode */}
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{def.label}</h3>
              <p className="text-[11px] text-slate-500">{def.description}</p>
            </div>
            {!def.supportsPanelStyle && (
              <button
                type="button"
                onClick={() => setSectionVisibility(sectionId, !sec.visible)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  sec.visible
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-100 text-slate-600'
                }`}
              >
                {sec.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                <span>{sec.visible ? 'Visible' : 'Hidden'}</span>
              </button>
            )}
          </div>

          {def.supportsPanelStyle && (
            <div>
              <label className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                <Settings2 className="h-3 w-3" />
                <span>Panel Coverage</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1">
                {(
                  [
                    { id: 'none', label: 'Open' },
                    { id: 'half', label: 'Half Wall' },
                    { id: 'full', label: 'Full Wall' },
                  ] as Array<{ id: PanelStyle; label: string }>
                ).map((opt) => {
                  const active = sec.panelStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPanelStyle(sectionId, opt.id)}
                      className={`rounded-md py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {def.isProceduralWall && (
                <p className="mt-1 text-[10px] text-slate-400">
                  Accessory wall fitted to the GLB frame bounds.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Color Swatches */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Palette className="h-3.5 w-3.5" />
              <span>Fabric Color</span>
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {sec.color.toUpperCase()}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {product.canopyColors.map((swatch) => {
              const selected = sec.color.toUpperCase() === swatch.hex.toUpperCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.name}
                  onClick={() => setSectionColor(sectionId, swatch.hex)}
                  className={`h-7 w-7 rounded-full border transition ${
                    selected
                      ? 'scale-110 border-slate-900 ring-2 ring-slate-900/25'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
            <input
              type="color"
              title="Custom Hex Color"
              value={sec.color}
              onChange={(e) => setSectionColor(sectionId, e.target.value)}
              className="h-7 w-7 cursor-pointer rounded-full border border-slate-300 bg-white p-0.5"
            />
          </div>
        </div>

        {/* Logos, Text & Layer Editor */}
        <div className="border-t border-slate-200 pt-4">
          <ElementToolbar sectionId={sectionId} />
        </div>
      </div>
    );
  }
}
