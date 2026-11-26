import * as THREE from 'three';
import type { CanvasElement, SectionConfig } from '../../types/configuration';
import type { UVRect } from '../loaders/tentModelAnalyzer';

const imageCache = new Map<string, HTMLImageElement>();
const pendingListeners = new Map<string, Set<() => void>>();

/**
 * Loads and caches an HTMLImageElement for fast repeated Canvas2D compositing.
 */
export function getCachedImage(src: string, onLoad?: () => void): HTMLImageElement | null {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }

  if (onLoad) {
    let listeners = pendingListeners.get(src);
    if (!listeners) {
      listeners = new Set();
      pendingListeners.set(src, listeners);
    }
    listeners.add(onLoad);
  }

  if (!existing) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    imageCache.set(src, img);
    img.onload = () => {
      const listeners = pendingListeners.get(src);
      if (listeners) {
        listeners.forEach((cb) => cb());
        pendingListeners.delete(src);
      }
    };
    img.onerror = () => {
      pendingListeners.delete(src);
    };
    img.src = src;
  }

  return null;
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  width: number,
  height: number,
  refHeight: number,
  onAssetLoad?: () => void
) {
  if (!el.visible) return;

  ctx.save();
  ctx.translate(el.x * width, el.y * height);
  ctx.rotate((el.rotation * Math.PI) / 180);
  ctx.globalAlpha = el.opacity ?? 1;

  if (el.type === 'logo') {
    const img = getCachedImage(el.src, onAssetLoad);
    const drawW = el.width * width;
    const drawH = el.height * height;
    if (img) {
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    }
  } else if (el.type === 'text') {
    const scaleFactor = height / refHeight;
    const fontSizePx = Math.max(10, el.fontSize * scaleFactor);
    const boxW = el.width * width;
    ctx.font = `${el.fontStyle} ${el.fontWeight} ${fontSizePx}px ${el.fontFamily}`;
    ctx.fillStyle = el.color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = el.textAlign;

    const lines = (el.text || '').split('\n');
    const lineHeight = fontSizePx * 1.15;
    const totalH = lines.length * lineHeight;
    const startY = -totalH / 2 + lineHeight / 2;

    const offsetX =
      el.textAlign === 'left' ? -boxW / 2 : el.textAlign === 'right' ? boxW / 2 : 0;

    lines.forEach((line, idx) => {
      ctx.fillText(line, offsetX, startY + idx * lineHeight);
    });
  }

  ctx.restore();
}

export function renderSectionToCanvas(
  canvas: HTMLCanvasElement,
  section: SectionConfig,
  refHeight: number,
  onAssetLoad?: () => void
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = section.color || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const sorted = [...section.elements].sort((a, b) => a.zIndex - b.zIndex);
  for (const el of sorted) {
    drawElement(ctx, el, width, height, refHeight, onAssetLoad);
  }
}

/**
 * Manages offscreen CanvasTextures for the GLB fabric atlas (roof + 4 valances)
 * and the procedural side/back wall panels, with clean GPU disposal.
 */
export class TentTextureManager {
  public readonly atlasCanvas: HTMLCanvasElement;
  public readonly atlasTexture: THREE.CanvasTexture;

  private readonly roofScratch: HTMLCanvasElement;
  private readonly valanceScratch: HTMLCanvasElement;
  private readonly wallCanvases: Record<'leftPanel' | 'rightPanel' | 'backPanel', HTMLCanvasElement>;
  public readonly wallTextures: Record<'leftPanel' | 'rightPanel' | 'backPanel', THREE.CanvasTexture>;

  constructor() {
    this.atlasCanvas = document.createElement('canvas');
    this.atlasCanvas.width = 2048;
    this.atlasCanvas.height = 2048;

    this.atlasTexture = new THREE.CanvasTexture(this.atlasCanvas);
    this.atlasTexture.flipY = false;
    this.atlasTexture.colorSpace = THREE.SRGBColorSpace;
    this.atlasTexture.anisotropy = 8;

    this.roofScratch = document.createElement('canvas');
    this.roofScratch.width = 1024;
    this.roofScratch.height = 1024;

    this.valanceScratch = document.createElement('canvas');
    this.valanceScratch.width = 1200;
    this.valanceScratch.height = 212;

    this.wallCanvases = {
      leftPanel: this.createWallCanvas(),
      rightPanel: this.createWallCanvas(),
      backPanel: this.createWallCanvas(),
    };

    this.wallTextures = {
      leftPanel: this.createWallTexture(this.wallCanvases.leftPanel),
      rightPanel: this.createWallTexture(this.wallCanvases.rightPanel),
      backPanel: this.createWallTexture(this.wallCanvases.backPanel),
    };
  }

  private createWallCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 716;
    return c;
  }

  private createWallTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  updateFabricAtlas(
    roof: SectionConfig,
    frontValance: SectionConfig,
    roofUv: UVRect,
    frontValanceUv: UVRect,
    baseLuminanceCanvas: HTMLCanvasElement | null,
    onAssetLoad?: () => void
  ): void {
    const ctx = this.atlasCanvas.getContext('2d');
    if (!ctx) return;

    const S = this.atlasCanvas.width;

    // 1. Base fill with roof color (covers roof slopes, side/back valances, and outer bleed)
    ctx.fillStyle = roof.color || '#FFFFFF';
    ctx.fillRect(0, 0, S, S);

    // 2. Render Roof 2D design into exact roof UV square
    renderSectionToCanvas(this.roofScratch, roof, 800, onAssetLoad);
    const rx = roofUv.uMin * S;
    const ry = roofUv.vMin * S;
    const rw = (roofUv.uMax - roofUv.uMin) * S;
    const rh = (roofUv.vMax - roofUv.vMin) * S;
    ctx.drawImage(this.roofScratch, rx, ry, rw, rh);

    // 3. Fill Front Valance trapezoid (respecting 45-degree corner miter seams) with frontValance.color
    const fvTopY = frontValanceUv.vMin * S;
    const fvColor = frontValance.color || '#FFFFFF';
    ctx.save();
    ctx.fillStyle = fvColor;
    ctx.beginPath();
    ctx.moveTo(rx, fvTopY);
    ctx.lineTo(rx + rw, fvTopY);
    ctx.lineTo(S, S);
    ctx.lineTo(0, S);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Render Front Valance 2D graphics cleanly onto the front valance band
    renderSectionToCanvas(this.valanceScratch, frontValance, 170, onAssetLoad);
    const vx = frontValanceUv.uMin * S;
    const vy = frontValanceUv.vMin * S;
    const vw = (frontValanceUv.uMax - frontValanceUv.uMin) * S;
    const vh = (frontValanceUv.vMax - frontValanceUv.vMin) * S;
    ctx.drawImage(this.valanceScratch, vx, vy, vw, vh);

    // 5. Multiply subtle fabric weave & seam shading from the original GLB texture
    if (baseLuminanceCanvas) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.7;
      ctx.drawImage(baseLuminanceCanvas, 0, 0, S, S);
      ctx.restore();
    }

    this.atlasTexture.needsUpdate = true;
  }

  updateWallTexture(
    panelId: 'leftPanel' | 'rightPanel' | 'backPanel',
    section: SectionConfig,
    onAssetLoad?: () => void
  ): void {
    const canvas = this.wallCanvases[panelId];
    renderSectionToCanvas(canvas, section, 560, onAssetLoad);
    this.wallTextures[panelId].needsUpdate = true;
  }

  dispose(): void {
    this.atlasTexture.dispose();
    this.wallTextures.leftPanel.dispose();
    this.wallTextures.rightPanel.dispose();
    this.wallTextures.backPanel.dispose();
  }
}
