import type { SectionId } from './configuration';

export type TentSizeId = '10x10' | '8x8' | '6.5x6.5' | '5x5';
export type FabricTypeId = 'standard-600d' | 'pro-600d-uv' | 'fire-retardant-cpai84';
export type FrameGradeId = 'standard-steel' | 'heavy-duty-hex-aluminum';

export interface TentSizeVariant {
  id: TentSizeId;
  label: string;
  dimensionsLabel: string;
  modelPath: string;
  /** Scale multiplier applied to the supplied GLB model so 10x10 scales Tent_8_8.glb proportionally */
  modelScale: number;
  shopifyVariantId: string;
  sku: string;
  note?: string;
}

export interface FabricOption {
  id: FabricTypeId;
  label: string;
  description: string;
  roughness: number;
}

export interface FrameGradeOption {
  id: FrameGradeId;
  label: string;
  description: string;
  metalness: number;
  roughness: number;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface SurfaceDefinition {
  id: SectionId;
  label: string;
  shortLabel: string;
  description: string;
  /** Reference pixel width for 2D editor & offscreen texture synthesis */
  canvasWidth: number;
  /** Reference pixel height for 2D editor & offscreen texture synthesis */
  canvasHeight: number;
  supportsPanelStyle: boolean;
  isProceduralWall: boolean;
}

export interface ProductDefinition {
  productId: string;
  productName: string;
  tagline: string;
  sizes: TentSizeVariant[];
  fabrics: FabricOption[];
  frameGrades: FrameGradeOption[];
  surfaces: Record<SectionId, SurfaceDefinition>;
  canopyColors: ColorSwatch[];
  frameColors: ColorSwatch[];
}
