import type Konva from 'konva';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Circle,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text as KonvaText,
  Transformer,
} from 'react-konva';
import { getProductDefinition } from '../../features/product/productCatalog';
import { useConfiguratorStore } from '../../store/configuratorStore';
import type { LogoElement, SectionId, TextElement } from '../../types/configuration';

function useLoadedHtmlImage(src: string): HTMLImageElement | undefined {
  const [img, setImg] = useState<HTMLImageElement | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (!cancelled) setImg(image);
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);
  return img;
}

interface LogoNodeProps {
  element: LogoElement;
  stageW: number;
  stageH: number;
  onSelect: () => void;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
  onLiveChange: (patch: Partial<LogoElement>) => void;
  onCommit: () => void;
}

function LogoNode({
  element,
  stageW,
  stageH,
  onSelect,
  onRegisterNode,
  onLiveChange,
  onCommit,
}: LogoNodeProps) {
  const img = useLoadedHtmlImage(element.src);
  const nodeRef = useRef<Konva.Image | null>(null);

  useEffect(() => {
    onRegisterNode(element.id, nodeRef.current);
    return () => onRegisterNode(element.id, null);
  }, [element.id, onRegisterNode]);

  const w = Math.max(12, element.width * stageW);
  const h = Math.max(12, element.height * stageH);

  return (
    <KonvaImage
      ref={nodeRef}
      image={img}
      x={element.x * stageW}
      y={element.y * stageH}
      width={w}
      height={h}
      offsetX={w / 2}
      offsetY={h / 2}
      rotation={element.rotation}
      opacity={element.opacity}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onCommit}
      onDragMove={(e) => {
        onLiveChange({
          x: Number((e.target.x() / stageW).toFixed(4)),
          y: Number((e.target.y() / stageH).toFixed(4)),
        });
      }}
      onTransformStart={onCommit}
      onTransformEnd={() => {
        const node = nodeRef.current;
        if (!node) return;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        const nextW = Math.max(16, node.width() * scaleX);
        const nextH = Math.max(16, node.height() * scaleY);
        onLiveChange({
          x: Number((node.x() / stageW).toFixed(4)),
          y: Number((node.y() / stageH).toFixed(4)),
          width: Number((nextW / stageW).toFixed(4)),
          height: Number((nextH / stageH).toFixed(4)),
          rotation: Math.round(node.rotation()),
        });
      }}
    />
  );
}

interface TextNodeProps {
  element: TextElement;
  stageW: number;
  stageH: number;
  refHeight: number;
  onSelect: () => void;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
  onLiveChange: (patch: Partial<TextElement>) => void;
  onCommit: () => void;
}

function TextNode({
  element,
  stageW,
  stageH,
  refHeight,
  onSelect,
  onRegisterNode,
  onLiveChange,
  onCommit,
}: TextNodeProps) {
  const nodeRef = useRef<Konva.Text | null>(null);

  useEffect(() => {
    onRegisterNode(element.id, nodeRef.current);
    return () => onRegisterNode(element.id, null);
  }, [element.id, onRegisterNode]);

  const w = Math.max(36, element.width * stageW);
  const h = Math.max(20, element.height * stageH);
  const fontSizePx = Math.max(10, element.fontSize * (stageH / refHeight));
  const fontStyle =
    [element.fontWeight === 'bold' ? 'bold' : '', element.fontStyle === 'italic' ? 'italic' : '']
      .filter(Boolean)
      .join(' ') || 'normal';

  return (
    <KonvaText
      ref={nodeRef}
      text={element.text}
      x={element.x * stageW}
      y={element.y * stageH}
      width={w}
      height={h}
      offsetX={w / 2}
      offsetY={h / 2}
      rotation={element.rotation}
      opacity={element.opacity}
      fontSize={fontSizePx}
      fontFamily={element.fontFamily}
      fontStyle={fontStyle}
      fill={element.color}
      align={element.textAlign}
      verticalAlign="middle"
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onCommit}
      onDragMove={(e) => {
        onLiveChange({
          x: Number((e.target.x() / stageW).toFixed(4)),
          y: Number((e.target.y() / stageH).toFixed(4)),
        });
      }}
      onTransformStart={onCommit}
      onTransformEnd={() => {
        const node = nodeRef.current;
        if (!node) return;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        const nextW = Math.max(30, node.width() * scaleX);
        const nextH = Math.max(18, node.height() * scaleY);
        const nextFontSize = Math.max(
          10,
          Math.min(180, Math.round(element.fontSize * ((scaleX + scaleY) / 2)))
        );
        onLiveChange({
          x: Number((node.x() / stageW).toFixed(4)),
          y: Number((node.y() / stageH).toFixed(4)),
          width: Number((nextW / stageW).toFixed(4)),
          height: Number((nextH / stageH).toFixed(4)),
          fontSize: nextFontSize,
          rotation: Math.round(node.rotation()),
        });
      }}
    />
  );
}

export function SurfaceEditor2D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodeMapRef = useRef<Map<string, Konva.Node>>(new Map());

  const [containerSize, setContainerSize] = useState({ width: 540, height: 380 });

  const productId = useConfiguratorStore((s) => s.productId);
  const activeTarget = useConfiguratorStore((s) => s.activeTarget);
  const sections = useConfiguratorStore((s) => s.sections);
  const selectedElementId = useConfiguratorStore((s) => s.selectedElementId);
  const setSelectedElementId = useConfiguratorStore((s) => s.setSelectedElementId);
  const setActiveTarget = useConfiguratorStore((s) => s.setActiveTarget);
  const updateElement = useConfiguratorStore((s) => s.updateElement);
  const commitHistorySnapshot = useConfiguratorStore((s) => s.commitHistorySnapshot);
  const registerScreenshotCapturers = useConfiguratorStore((s) => s.registerScreenshotCapturers);

  // If user is currently viewing 'frame', fall back 2D editor to frontValance or allow quick switch
  const activeSectionId: SectionId =
    activeTarget === 'frame' ? 'frontValance' : activeTarget;
  const section = sections[activeSectionId];
  const product = getProductDefinition(productId);
  const surfaceDef = product.surfaces[activeSectionId];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 60 && height > 60) {
          setContainerSize({ width, height });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { stageW, stageH } = useMemo(() => {
    const padX = 32;
    const padY = 32;
    const availW = Math.max(160, containerSize.width - padX);
    const availH = Math.max(120, containerSize.height - padY);
    const aspect = surfaceDef.canvasWidth / surfaceDef.canvasHeight;

    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }
    return { stageW: Math.round(w), stageH: Math.round(h) };
  }, [containerSize, surfaceDef.canvasWidth, surfaceDef.canvasHeight]);

  const registerNode = (id: string, node: Konva.Node | null) => {
    if (node) nodeMapRef.current.set(id, node);
    else nodeMapRef.current.delete(id);
  };

  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    if (selectedElementId) {
      const node = nodeMapRef.current.get(selectedElementId);
      if (node) {
        tr.nodes([node]);
        tr.getLayer()?.batchDraw();
        return;
      }
    }
    tr.nodes([]);
    tr.getLayer()?.batchDraw();
  }, [selectedElementId, section.elements, stageW, stageH]);

  useEffect(() => {
    registerScreenshotCapturers({
      capture2D: () => {
        try {
          return stageRef.current?.toDataURL({ pixelRatio: 2 }) ?? null;
        } catch {
          return null;
        }
      },
    });
  }, [registerScreenshotCapturers]);

  const sortedElements = useMemo(
    () => [...section.elements].filter((e) => e.visible).sort((a, b) => a.zIndex - b.zIndex),
    [section.elements]
  );

  const isDarkBg = [
    '#18181B',
    '#1D4ED8',
    '#1E3A8A',
    '#DC2626',
    '#15803D',
    '#475569',
    '#0F766E',
    '#7E22CE',
  ].includes(section.color.toUpperCase());

  const guideStroke = isDarkBg ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)';
  const guideText = isDarkBg ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.45)';

  return (
    <div className="flex h-full w-full flex-col bg-slate-100/70">
      {/* Compact Surface Tab Bar inside 2D Editor */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {(Object.keys(product.surfaces) as SectionId[]).map((id) => {
            const def = product.surfaces[id];
            const isActive = activeSectionId === id;
            const count = sections[id].elements.length;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTarget(id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: sections[id].color }}
                />
                <span>{def.shortLabel}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[10px] ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          {surfaceDef.label} · Normalized 2D Canvas
        </span>
      </div>

      {/* Canvas Container */}
      <div
        ref={containerRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4"
      >
        <div className="overflow-hidden rounded-lg border border-slate-300/90 bg-white shadow-sm">
          <Stage
            ref={stageRef}
            width={stageW}
            height={stageH}
            onMouseDown={(e) => {
              if (e.target === e.target.getStage() || e.target.name() === 'surface-bg') {
                setSelectedElementId(null);
              }
            }}
            onTouchStart={(e) => {
              if (e.target === e.target.getStage() || e.target.name() === 'surface-bg') {
                setSelectedElementId(null);
              }
            }}
          >
            <Layer>
              {/* Section Base Color */}
              <Rect
                name="surface-bg"
                x={0}
                y={0}
                width={stageW}
                height={stageH}
                fill={section.color}
              />

              {/* Template Guides (non-intrusive visual framing) */}
              <Group listening={false}>
                {activeSectionId === 'roof' ? (
                  <>
                    <Line
                      points={[0, 0, stageW, stageH]}
                      stroke={guideStroke}
                      strokeWidth={1}
                      dash={[6, 4]}
                    />
                    <Line
                      points={[stageW, 0, 0, stageH]}
                      stroke={guideStroke}
                      strokeWidth={1}
                      dash={[6, 4]}
                    />
                    <Circle
                      x={stageW / 2}
                      y={stageH / 2}
                      radius={4}
                      fill={guideStroke}
                    />
                    <KonvaText
                      text="FRONT SLOPE (FACING VIEWER)"
                      x={0}
                      y={stageH - 22}
                      width={stageW}
                      align="center"
                      fontSize={10}
                      fontStyle="bold"
                      fill={guideText}
                    />
                    <KonvaText
                      text="BACK SLOPE"
                      x={0}
                      y={10}
                      width={stageW}
                      align="center"
                      fontSize={10}
                      fontStyle="bold"
                      fill={guideText}
                    />
                    <KonvaText
                      text="PEAK"
                      x={stageW / 2 - 20}
                      y={stageH / 2 - 16}
                      width={40}
                      align="center"
                      fontSize={9}
                      fill={guideText}
                    />
                  </>
                ) : (
                  <Rect
                    x={stageW * 0.04}
                    y={stageH * 0.08}
                    width={stageW * 0.92}
                    height={stageH * 0.84}
                    stroke={guideStroke}
                    strokeWidth={1}
                    dash={[5, 4]}
                  />
                )}
              </Group>

              {/* Active Graphics Elements */}
              {sortedElements.map((el) =>
                el.type === 'logo' ? (
                  <LogoNode
                    key={el.id}
                    element={el}
                    stageW={stageW}
                    stageH={stageH}
                    onSelect={() => setSelectedElementId(el.id)}
                    onRegisterNode={registerNode}
                    onCommit={commitHistorySnapshot}
                    onLiveChange={(patch) => updateElement(activeSectionId, el.id, patch)}
                  />
                ) : (
                  <TextNode
                    key={el.id}
                    element={el}
                    stageW={stageW}
                    stageH={stageH}
                    refHeight={surfaceDef.canvasHeight}
                    onSelect={() => setSelectedElementId(el.id)}
                    onRegisterNode={registerNode}
                    onCommit={commitHistorySnapshot}
                    onLiveChange={(patch) => updateElement(activeSectionId, el.id, patch)}
                  />
                )
              )}

              <Transformer
                ref={transformerRef}
                rotateEnabled
                keepRatio={false}
                borderStroke="#2563eb"
                anchorStroke="#2563eb"
                anchorFill="#ffffff"
                anchorSize={8}
                boundBoxFunc={(oldBox, newBox) => {
                  if (newBox.width < 16 || newBox.height < 14) return oldBox;
                  return newBox;
                }}
              />
            </Layer>
          </Stage>
        </div>

        {/* Empty State Hint */}
        {section.elements.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
            <span className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-xs">
              Upload a logo or add custom text from the left sidebar to decorate {surfaceDef.label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
