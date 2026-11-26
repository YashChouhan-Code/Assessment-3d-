import type { PricingBreakdown } from './pricing';
import type { FabricTypeId, FrameGradeId, TentSizeId } from './product';

export type SectionId =
  | 'roof'
  | 'frontValance'
  | 'leftPanel'
  | 'rightPanel'
  | 'backPanel';

export type ConfigurableTarget = SectionId | 'frame';

export type PanelStyle = 'none' | 'half' | 'full';

export interface CanvasElementBase {
  id: string;
  type: 'logo' | 'text';
  name: string;
  /** Normalized center X position (0 = left edge, 1 = right edge) */
  x: number;
  /** Normalized center Y position (0 = top edge, 1 = bottom edge) */
  y: number;
  /** Normalized width relative to surface width (0..1) */
  width: number;
  /** Normalized height relative to surface height (0..1) */
  height: number;
  /** Rotation in degrees (-180..180 or 0..360) */
  rotation: number;
  opacity: number;
  visible: boolean;
  zIndex: number;
}

export interface LogoElement extends CanvasElementBase {
  type: 'logo';
  src: string;
  originalFilename: string;
  mimeType: string;
  naturalWidth: number;
  naturalHeight: number;
  uploadedAssetId?: string;
}

export interface TextElement extends CanvasElementBase {
  type: 'text';
  text: string;
  color: string;
  fontFamily: string;
  /** Font size in reference canvas pixels (scaled proportionally on 2D/3D) */
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textAlign: 'left' | 'center' | 'right';
}

export type CanvasElement = LogoElement | TextElement;

export interface SectionConfig {
  id: SectionId;
  label: string;
  color: string;
  visible: boolean;
  /** Used by side and back panels to toggle Open / Half Wall / Full Wall */
  panelStyle?: PanelStyle;
  elements: CanvasElement[];
}

export interface FrameConfig {
  color: string;
  finish: 'powder-coated' | 'brushed-aluminum';
  grade: FrameGradeId;
  weightKit: boolean;
  visible: boolean;
}

export interface ProductVariantSelection {
  size: TentSizeId;
  fabric: FabricTypeId;
  frameGrade: FrameGradeId;
}

export interface ProductConfiguration {
  configId: string;
  productId: string;
  productName: string;
  variant: ProductVariantSelection;
  sections: Record<SectionId, SectionConfig>;
  frame: FrameConfig;
  pricing: PricingBreakdown;
  updatedAt: string;
}

export type CameraViewPreset = 'perspective' | 'front' | 'back' | 'left' | 'right' | 'top';

export type ViewportMode = '3d' | '2d' | 'split';
