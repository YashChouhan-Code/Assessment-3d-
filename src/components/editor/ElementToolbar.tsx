import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  Download,
  Eye,
  EyeOff,
  Italic,
  Redo2,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';
import { getProductDefinition, TEXT_FONT_FAMILIES } from '../../features/product/productCatalog';
import { uploadLogoAsset } from '../../services/pricingService';
import { useConfiguratorStore } from '../../store/configuratorStore';
import type { SectionId } from '../../types/configuration';

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.svg'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 400,
        height: img.naturalHeight || 400,
      });
    img.onerror = () => reject(new Error('Could not decode image dimensions.'));
    img.src = src;
  });
}

export function ElementToolbar({ sectionId }: { sectionId: SectionId }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const productId = useConfiguratorStore((s) => s.productId);
  const section = useConfiguratorStore((s) => s.sections[sectionId]);
  const selectedElementId = useConfiguratorStore((s) => s.selectedElementId);
  const historyPast = useConfiguratorStore((s) => s.historyPast);
  const historyFuture = useConfiguratorStore((s) => s.historyFuture);
  const capture2DScreenshot = useConfiguratorStore((s) => s.capture2DScreenshot);

  const addLogoElement = useConfiguratorStore((s) => s.addLogoElement);
  const addTextElement = useConfiguratorStore((s) => s.addTextElement);
  const updateElement = useConfiguratorStore((s) => s.updateElement);
  const deleteElement = useConfiguratorStore((s) => s.deleteElement);
  const duplicateElement = useConfiguratorStore((s) => s.duplicateElement);
  const reorderElement = useConfiguratorStore((s) => s.reorderElement);
  const setSelectedElementId = useConfiguratorStore((s) => s.setSelectedElementId);
  const undo = useConfiguratorStore((s) => s.undo);
  const redo = useConfiguratorStore((s) => s.redo);

  const selectedElement = section.elements.find((e) => e.id === selectedElementId) ?? null;
  const surfaceDef = getProductDefinition(productId).surfaces[sectionId];

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setUploadError('Only PNG, JPG, JPEG, or SVG files are supported.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setUploadError('File exceeds 5 MB limit.');
      return;
    }

    setUploading(true);
    try {
      // Read data URL locally for instant rendering & PDF embedding
      const dataUrl = await readFileAsDataUrl(file);
      const dims = await loadImageDimensions(dataUrl);

      let uploadedAssetId: string | undefined;
      try {
        const res = await uploadLogoAsset(file);
        uploadedAssetId = res.assetId;
      } catch {
        // Backend upload is optional if running offline/preview; local dataUrl still works seamlessly
      }

      addLogoElement(sectionId, {
        src: dataUrl,
        originalFilename: file.name,
        mimeType: file.type || 'image/png',
        naturalWidth: dims.width,
        naturalHeight: dims.height,
        uploadedAssetId,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to process logo file.');
    } finally {
      setUploading(false);
    }
  };

  const handleExport2D = () => {
    const dataUrl = capture2DScreenshot?.();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `${sectionId}-design-preview.png`;
    link.href = dataUrl;
    link.click();
  };

  const sortedLayers = [...section.elements].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <div className="space-y-4">
      {/* Primary Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading…' : 'Upload Logo'}</span>
        </button>
        <button
          type="button"
          onClick={() => addTextElement(sectionId)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
        >
          <Type className="h-3.5 w-3.5" />
          <span>Add Text</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
          onChange={handleFileSelected}
          className="hidden"
        />
      </div>

      {uploadError && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
          {uploadError}
        </p>
      )}

      {/* Undo / Redo / Export Row */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={undo}
            disabled={historyPast.length === 0}
            title="Undo"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyFuture.length === 0}
            title="Redo"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
            <span>Redo</span>
          </button>
        </div>
        <button
          type="button"
          onClick={handleExport2D}
          disabled={!capture2DScreenshot}
          title="Export 2D canvas preview PNG"
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          <span>2D PNG</span>
        </button>
      </div>

      {/* Selected Element Properties */}
      {selectedElement && (
        <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/40 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              {selectedElement.type === 'text' ? 'Edit Text Layer' : 'Edit Logo Layer'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => duplicateElement(sectionId, selectedElement.id)}
                title="Duplicate"
                className="rounded p-1 text-slate-600 hover:bg-white hover:text-slate-900"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteElement(sectionId, selectedElement.id)}
                title="Delete"
                className="rounded p-1 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {selectedElement.type === 'text' && (
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Text Content
                </label>
                <textarea
                  rows={2}
                  value={selectedElement.text}
                  onChange={(e) =>
                    updateElement(sectionId, selectedElement.id, {
                      text: e.target.value,
                      name: e.target.value.slice(0, 20) || 'Text Layer',
                    })
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Font Family
                  </label>
                  <select
                    value={selectedElement.fontFamily}
                    onChange={(e) =>
                      updateElement(sectionId, selectedElement.id, { fontFamily: e.target.value }, true)
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900"
                  >
                    {TEXT_FONT_FAMILIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Text Color
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={selectedElement.color}
                      onChange={(e) =>
                        updateElement(sectionId, selectedElement.id, { color: e.target.value })
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                    />
                    <span className="font-mono text-[11px] text-slate-600">
                      {selectedElement.color.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateElement(
                        sectionId,
                        selectedElement.id,
                        {
                          fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold',
                        },
                        true
                      )
                    }
                    className={`rounded border p-1.5 ${
                      selectedElement.fontWeight === 'bold'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateElement(
                        sectionId,
                        selectedElement.id,
                        {
                          fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic',
                        },
                        true
                      )
                    }
                    className={`rounded border p-1.5 ${
                      selectedElement.fontStyle === 'italic'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  {(['left', 'center', 'right'] as const).map((align) => (
                    <button
                      key={align}
                      type="button"
                      onClick={() =>
                        updateElement(sectionId, selectedElement.id, { textAlign: align }, true)
                      }
                      className={`rounded border p-1.5 ${
                        selectedElement.textAlign === align
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {align === 'left' ? (
                        <AlignLeft className="h-3.5 w-3.5" />
                      ) : align === 'center' ? (
                        <AlignCenter className="h-3.5 w-3.5" />
                      ) : (
                        <AlignRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-600">
                  <span>Font Size</span>
                  <span>{selectedElement.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={140}
                  value={selectedElement.fontSize}
                  onChange={(e) =>
                    updateElement(sectionId, selectedElement.id, {
                      fontSize: Number(e.target.value),
                    })
                  }
                  className="w-full accent-slate-900"
                />
              </div>
            </div>
          )}

          {/* Shared Position / Scale / Rotation Controls */}
          <div className="space-y-2 border-t border-slate-200/80 pt-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-slate-600">
                  <span>Pos X</span>
                  <span>{Math.round(selectedElement.x * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.01}
                  value={selectedElement.x}
                  onChange={(e) =>
                    updateElement(sectionId, selectedElement.id, { x: Number(e.target.value) })
                  }
                  className="w-full accent-slate-900"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-slate-600">
                  <span>Pos Y</span>
                  <span>{Math.round(selectedElement.y * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.01}
                  value={selectedElement.y}
                  onChange={(e) =>
                    updateElement(sectionId, selectedElement.id, { y: Number(e.target.value) })
                  }
                  className="w-full accent-slate-900"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px] text-slate-600">
                <span>Width Scale</span>
                <span>{Math.round(selectedElement.width * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.08}
                max={0.95}
                step={0.01}
                value={selectedElement.width}
                onChange={(e) => {
                  const newW = Number(e.target.value);
                  const ratio = selectedElement.width > 0 ? newW / selectedElement.width : 1;
                  updateElement(sectionId, selectedElement.id, {
                    width: newW,
                    height: Number(Math.min(0.95, selectedElement.height * ratio).toFixed(4)),
                  });
                }}
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px] text-slate-600">
                <span>Rotation</span>
                <span>{Math.round(selectedElement.rotation)}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={selectedElement.rotation}
                onChange={(e) =>
                  updateElement(sectionId, selectedElement.id, {
                    rotation: Number(e.target.value),
                  })
                }
                className="w-full accent-slate-900"
              />
            </div>

            {/* Quick Slope Alignment Helpers for Roof */}
            {sectionId === 'roof' && (
              <div>
                <p className="mb-1 text-[11px] font-medium text-slate-600">
                  Quick Place on Roof Slope
                </p>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { label: 'Front', x: 0.5, y: 0.72, rot: 0 },
                    { label: 'Back', x: 0.5, y: 0.28, rot: 180 },
                    { label: 'Left', x: 0.28, y: 0.5, rot: 90 },
                    { label: 'Right', x: 0.72, y: 0.5, rot: -90 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        updateElement(
                          sectionId,
                          selectedElement.id,
                          { x: preset.x, y: preset.y, rotation: preset.rot },
                          true
                        )
                      }
                      className="rounded border border-slate-200 bg-white py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Layer Stack Management */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-semibold text-slate-700">
            {surfaceDef.shortLabel} Layers ({sortedLayers.length})
          </h4>
        </div>

        {sortedLayers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-[11px] text-slate-500">
            No logos or text added yet.
          </p>
        ) : (
          <div className="space-y-1.5">
            {sortedLayers.map((el) => {
              const isSelected = el.id === selectedElementId;
              return (
                <div
                  key={el.id}
                  onClick={() => setSelectedElementId(el.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/70 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                      {el.type}
                    </span>
                    <span className="truncate font-medium">{el.name}</span>
                  </div>
                  <div
                    className="flex items-center gap-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => reorderElement(sectionId, el.id, 'up')}
                      title="Bring Forward"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => reorderElement(sectionId, el.id, 'down')}
                      title="Send Backward"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateElement(sectionId, el.id, { visible: !el.visible }, true)
                      }
                      title={el.visible ? 'Hide layer' : 'Show layer'}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    >
                      {el.visible ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3 text-slate-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteElement(sectionId, el.id)}
                      title="Delete layer"
                      className="rounded p-1 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
