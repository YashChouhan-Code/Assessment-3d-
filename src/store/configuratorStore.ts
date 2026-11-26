import { create } from 'zustand';
import { getProductDefinition } from '../features/product/productCatalog';
import type {
  CameraViewPreset,
  CanvasElement,
  ConfigurableTarget,
  FrameConfig,
  LogoElement,
  PanelStyle,
  ProductConfiguration,
  ProductVariantSelection,
  SectionConfig,
  SectionId,
  TextElement,
  ViewportMode,
} from '../types/configuration';
import type { PricingBreakdown } from '../types/pricing';
import type { ShopifyCartResponse } from '../types/shopify';

function generateConfigId(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `CFG-${num}`;
}

function generateElementId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface ConfigSnapshot {
  variant: ProductVariantSelection;
  sections: Record<SectionId, SectionConfig>;
  frame: FrameConfig;
}

function cloneSnapshot(s: ConfigSnapshot): ConfigSnapshot {
  return JSON.parse(JSON.stringify(s)) as ConfigSnapshot;
}

function createInitialSections(): Record<SectionId, SectionConfig> {
  return {
    roof: {
      id: 'roof',
      label: 'Canopy Roof',
      color: '#1D4ED8',
      visible: true,
      elements: [],
    },
    frontValance: {
      id: 'frontValance',
      label: 'Front Valance',
      color: '#1E3A8A',
      visible: true,
      elements: [
        {
          id: 'el-default-valance-text',
          type: 'text',
          name: 'Brand Headline',
          x: 0.5,
          y: 0.5,
          width: 0.65,
          height: 0.55,
          rotation: 0,
          opacity: 1,
          visible: true,
          zIndex: 1,
          text: 'YOUR BRAND HERE',
          color: '#FFFFFF',
          fontFamily: 'Montserrat, sans-serif',
          fontSize: 64,
          fontWeight: 'bold',
          fontStyle: 'normal',
          textAlign: 'center',
        },
      ],
    },
    leftPanel: {
      id: 'leftPanel',
      label: 'Left Side Panel',
      color: '#FFFFFF',
      visible: true,
      panelStyle: 'half',
      elements: [],
    },
    rightPanel: {
      id: 'rightPanel',
      label: 'Right Side Panel',
      color: '#FFFFFF',
      visible: true,
      panelStyle: 'half',
      elements: [],
    },
    backPanel: {
      id: 'backPanel',
      label: 'Back Panel',
      color: '#F8FAFC',
      visible: true,
      panelStyle: 'full',
      elements: [],
    },
  };
}

const INITIAL_VARIANT: ProductVariantSelection = {
  size: '10x10',
  fabric: 'standard-600d',
  frameGrade: 'standard-steel',
};

const INITIAL_FRAME: FrameConfig = {
  color: '#1F2937',
  finish: 'powder-coated',
  grade: 'standard-steel',
  weightKit: false,
  visible: true,
};

const INITIAL_PRICING: PricingBreakdown = {
  currency: 'USD',
  basePrice: 499,
  optionsPrice: 225,
  customizationPrice: 95,
  totalPrice: 819,
  lineItems: [],
  calculatedAt: new Date().toISOString(),
};

export interface ConfiguratorState {
  configId: string;
  productId: string;
  productName: string;
  variant: ProductVariantSelection;
  sections: Record<SectionId, SectionConfig>;
  frame: FrameConfig;

  activeTarget: ConfigurableTarget;
  selectedElementId: string | null;
  viewportMode: ViewportMode;
  cameraPreset: CameraViewPreset;
  cameraResetNonce: number;

  pricing: PricingBreakdown;
  pricingLoading: boolean;
  pricingError: string | null;

  cart: ShopifyCartResponse | null;
  cartLoading: boolean;
  cartError: string | null;
  isCartDrawerOpen: boolean;

  historyPast: ConfigSnapshot[];
  historyFuture: ConfigSnapshot[];

  capture3DScreenshot: (() => string | null) | null;
  capture2DScreenshot: (() => string | null) | null;

  // Actions
  initProduct: (productId: string) => void;
  setActiveTarget: (target: ConfigurableTarget) => void;
  setSelectedElementId: (elementId: string | null) => void;
  setViewportMode: (mode: ViewportMode) => void;
  setCameraPreset: (preset: CameraViewPreset) => void;
  triggerCameraReset: () => void;

  setVariant: (patch: Partial<ProductVariantSelection>) => void;
  setFrameConfig: (patch: Partial<FrameConfig>) => void;

  setSectionColor: (sectionId: SectionId, color: string) => void;
  setSectionVisibility: (sectionId: SectionId, visible: boolean) => void;
  setPanelStyle: (sectionId: SectionId, style: PanelStyle) => void;

  addLogoElement: (
    sectionId: SectionId,
    asset: {
      src: string;
      originalFilename: string;
      mimeType: string;
      naturalWidth: number;
      naturalHeight: number;
      uploadedAssetId?: string;
    }
  ) => void;
  addTextElement: (sectionId: SectionId, initialText?: string) => void;
  updateElement: (
    sectionId: SectionId,
    elementId: string,
    patch: Partial<LogoElement> | Partial<TextElement>,
    recordHistory?: boolean
  ) => void;
  commitHistorySnapshot: () => void;
  deleteElement: (sectionId: SectionId, elementId: string) => void;
  duplicateElement: (sectionId: SectionId, elementId: string) => void;
  reorderElement: (
    sectionId: SectionId,
    elementId: string,
    direction: 'up' | 'down' | 'top' | 'bottom'
  ) => void;

  undo: () => void;
  redo: () => void;
  resetConfiguration: () => void;

  setPricingState: (state: {
    pricing?: PricingBreakdown;
    loading?: boolean;
    error?: string | null;
  }) => void;
  setCartState: (state: {
    cart?: ShopifyCartResponse | null;
    loading?: boolean;
    error?: string | null;
    openDrawer?: boolean;
  }) => void;
  setCartDrawerOpen: (open: boolean) => void;

  registerScreenshotCapturers: (fns: {
    capture3D?: () => string | null;
    capture2D?: () => string | null;
  }) => void;

  getConfigurationSchema: () => ProductConfiguration;
}

export const useConfiguratorStore = create<ConfiguratorState>((set, get) => {
  const pushHistory = (state: ConfiguratorState): Partial<ConfiguratorState> => ({
    historyPast: [
      ...state.historyPast.slice(-39),
      cloneSnapshot({
        variant: state.variant,
        sections: state.sections,
        frame: state.frame,
      }),
    ],
    historyFuture: [],
  });

  return {
    configId: generateConfigId(),
    productId: 'custom-canopy-10x10',
    productName: '10x10 Custom Logo Canopy Tent',
    variant: { ...INITIAL_VARIANT },
    sections: createInitialSections(),
    frame: { ...INITIAL_FRAME },

    activeTarget: 'frontValance',
    selectedElementId: null,
    viewportMode: 'split',
    cameraPreset: 'perspective',
    cameraResetNonce: 0,

    pricing: INITIAL_PRICING,
    pricingLoading: false,
    pricingError: null,

    cart: null,
    cartLoading: false,
    cartError: null,
    isCartDrawerOpen: false,

    historyPast: [],
    historyFuture: [],

    capture3DScreenshot: null,
    capture2DScreenshot: null,

    initProduct: (productId) => {
      const def = getProductDefinition(productId);
      set({
        productId: def.productId,
        productName: def.productName,
      });
    },

    setActiveTarget: (target) => {
      set({ activeTarget: target, selectedElementId: null });
    },

    setSelectedElementId: (elementId) => set({ selectedElementId: elementId }),

    setViewportMode: (mode) => set({ viewportMode: mode }),

    setCameraPreset: (preset) =>
      set((s) => ({
        cameraPreset: preset,
        cameraResetNonce: s.cameraResetNonce + 1,
      })),

    triggerCameraReset: () =>
      set((s) => ({
        cameraPreset: 'perspective',
        cameraResetNonce: s.cameraResetNonce + 1,
      })),

    setVariant: (patch) =>
      set((s) => ({
        ...pushHistory(s),
        variant: { ...s.variant, ...patch },
        frame:
          patch.frameGrade !== undefined
            ? { ...s.frame, grade: patch.frameGrade }
            : s.frame,
      })),

    setFrameConfig: (patch) =>
      set((s) => ({
        ...pushHistory(s),
        frame: { ...s.frame, ...patch },
        variant:
          patch.grade !== undefined
            ? { ...s.variant, frameGrade: patch.grade }
            : s.variant,
      })),

    setSectionColor: (sectionId, color) =>
      set((s) => {
        const sec = s.sections[sectionId];
        const autoReveal =
          sec.panelStyle === 'none' ? { visible: true, panelStyle: 'full' as PanelStyle } : {};
        return {
          ...pushHistory(s),
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              ...autoReveal,
              color,
            },
          },
        };
      }),

    setSectionVisibility: (sectionId, visible) =>
      set((s) => {
        const sec = s.sections[sectionId];
        return {
          ...pushHistory(s),
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              visible,
              panelStyle:
                sec.panelStyle !== undefined
                  ? visible
                    ? sec.panelStyle === 'none'
                      ? 'full'
                      : sec.panelStyle
                    : 'none'
                  : undefined,
            },
          },
        };
      }),

    setPanelStyle: (sectionId, style) =>
      set((s) => ({
        ...pushHistory(s),
        sections: {
          ...s.sections,
          [sectionId]: {
            ...s.sections[sectionId],
            panelStyle: style,
            visible: style !== 'none',
          },
        },
      })),

    addLogoElement: (sectionId, asset) =>
      set((s) => {
        const sec = s.sections[sectionId];
        const def = getProductDefinition(s.productId).surfaces[sectionId];
        const surfaceAspect = def.canvasWidth / def.canvasHeight;
        const imgAspect =
          asset.naturalHeight > 0 ? asset.naturalWidth / asset.naturalHeight : 1;

        // Fit logo cleanly inside ~42% of surface height/width while preserving aspect ratio
        let normH = sectionId === 'frontValance' ? 0.65 : 0.34;
        let normW = (normH * imgAspect) / surfaceAspect;
        if (normW > 0.55) {
          normW = 0.55;
          normH = (normW * surfaceAspect) / imgAspect;
        }

        const maxZ = sec.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
        // Place roof logos on the Front Slope by default (y = 0.72) so they are visible on initial camera
        const defaultY = sectionId === 'roof' ? 0.72 : 0.5;

        const newLogo: LogoElement = {
          id: generateElementId('logo'),
          type: 'logo',
          name: asset.originalFilename.replace(/\.[^.]+$/, '') || 'Uploaded Logo',
          x: 0.5,
          y: defaultY,
          width: Number(normW.toFixed(4)),
          height: Number(normH.toFixed(4)),
          rotation: 0,
          opacity: 1,
          visible: true,
          zIndex: maxZ + 1,
          src: asset.src,
          originalFilename: asset.originalFilename,
          mimeType: asset.mimeType,
          naturalWidth: asset.naturalWidth,
          naturalHeight: asset.naturalHeight,
          uploadedAssetId: asset.uploadedAssetId,
        };

        const autoReveal =
          sec.panelStyle === 'none' ? { visible: true, panelStyle: 'full' as PanelStyle } : {};

        return {
          ...pushHistory(s),
          selectedElementId: newLogo.id,
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              ...autoReveal,
              visible: true,
              elements: [...sec.elements, newLogo],
            },
          },
        };
      }),

    addTextElement: (sectionId, initialText = 'CUSTOM TEXT') =>
      set((s) => {
        const sec = s.sections[sectionId];
        const maxZ = sec.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
        const isDarkBg = ['#18181B', '#1D4ED8', '#1E3A8A', '#DC2626', '#15803D', '#475569', '#0F766E', '#7E22CE'].includes(
          sec.color.toUpperCase()
        );
        const defaultY = sectionId === 'roof' ? 0.72 : 0.5;

        const newText: TextElement = {
          id: generateElementId('text'),
          type: 'text',
          name: initialText.slice(0, 20) || 'Text Layer',
          x: 0.5,
          y: defaultY,
          width: sectionId === 'frontValance' ? 0.5 : 0.48,
          height: sectionId === 'frontValance' ? 0.45 : 0.16,
          rotation: 0,
          opacity: 1,
          visible: true,
          zIndex: maxZ + 1,
          text: initialText,
          color: isDarkBg ? '#FFFFFF' : '#0F172A',
          fontFamily: 'Montserrat, sans-serif',
          fontSize: sectionId === 'frontValance' ? 58 : 48,
          fontWeight: 'bold',
          fontStyle: 'normal',
          textAlign: 'center',
        };

        const autoReveal =
          sec.panelStyle === 'none' ? { visible: true, panelStyle: 'full' as PanelStyle } : {};

        return {
          ...pushHistory(s),
          selectedElementId: newText.id,
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              ...autoReveal,
              visible: true,
              elements: [...sec.elements, newText],
            },
          },
        };
      }),

    updateElement: (sectionId, elementId, patch, recordHistory = false) =>
      set((s) => {
        const sec = s.sections[sectionId];
        const historyPatch = recordHistory ? pushHistory(s) : {};
        return {
          ...historyPatch,
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              elements: sec.elements.map((el) =>
                el.id === elementId ? ({ ...el, ...patch } as CanvasElement) : el
              ),
            },
          },
        };
      }),

    commitHistorySnapshot: () =>
      set((s) => ({
        ...pushHistory(s),
      })),

    deleteElement: (sectionId, elementId) =>
      set((s) => {
        const sec = s.sections[sectionId];
        return {
          ...pushHistory(s),
          selectedElementId: s.selectedElementId === elementId ? null : s.selectedElementId,
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              elements: sec.elements.filter((el) => el.id !== elementId),
            },
          },
        };
      }),

    duplicateElement: (sectionId, elementId) =>
      set((s) => {
        const sec = s.sections[sectionId];
        const source = sec.elements.find((el) => el.id === elementId);
        if (!source) return s;
        const maxZ = sec.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
        const copy: CanvasElement = {
          ...(JSON.parse(JSON.stringify(source)) as CanvasElement),
          id: generateElementId(source.type),
          name: `${source.name} (Copy)`,
          x: Math.min(0.92, source.x + 0.04),
          y: Math.min(0.92, source.y + 0.04),
          zIndex: maxZ + 1,
        };
        return {
          ...pushHistory(s),
          selectedElementId: copy.id,
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              elements: [...sec.elements, copy],
            },
          },
        };
      }),

    reorderElement: (sectionId, elementId, direction) =>
      set((s) => {
        const sec = s.sections[sectionId];
        const sorted = [...sec.elements].sort((a, b) => a.zIndex - b.zIndex);
        const idx = sorted.findIndex((e) => e.id === elementId);
        if (idx === -1) return s;

        const [item] = sorted.splice(idx, 1);
        if (direction === 'up') sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
        else if (direction === 'down') sorted.splice(Math.max(0, idx - 1), 0, item);
        else if (direction === 'top') sorted.push(item);
        else if (direction === 'bottom') sorted.unshift(item);

        const reindexed = sorted.map((el, i) => ({ ...el, zIndex: i + 1 }));
        return {
          ...pushHistory(s),
          sections: {
            ...s.sections,
            [sectionId]: {
              ...sec,
              elements: reindexed,
            },
          },
        };
      }),

    undo: () =>
      set((s) => {
        if (s.historyPast.length === 0) return s;
        const previous = s.historyPast[s.historyPast.length - 1];
        const currentSnapshot = cloneSnapshot({
          variant: s.variant,
          sections: s.sections,
          frame: s.frame,
        });
        return {
          variant: previous.variant,
          sections: previous.sections,
          frame: previous.frame,
          selectedElementId: null,
          historyPast: s.historyPast.slice(0, -1),
          historyFuture: [currentSnapshot, ...s.historyFuture.slice(0, 39)],
        };
      }),

    redo: () =>
      set((s) => {
        if (s.historyFuture.length === 0) return s;
        const next = s.historyFuture[0];
        const currentSnapshot = cloneSnapshot({
          variant: s.variant,
          sections: s.sections,
          frame: s.frame,
        });
        return {
          variant: next.variant,
          sections: next.sections,
          frame: next.frame,
          selectedElementId: null,
          historyPast: [...s.historyPast.slice(-39), currentSnapshot],
          historyFuture: s.historyFuture.slice(1),
        };
      }),

    resetConfiguration: () =>
      set((s) => ({
        ...pushHistory(s),
        configId: generateConfigId(),
        variant: { ...INITIAL_VARIANT },
        sections: createInitialSections(),
        frame: { ...INITIAL_FRAME },
        selectedElementId: null,
      })),

    setPricingState: ({ pricing, loading, error }) =>
      set((s) => ({
        pricing: pricing !== undefined ? pricing : s.pricing,
        pricingLoading: loading !== undefined ? loading : s.pricingLoading,
        pricingError: error !== undefined ? error : s.pricingError,
      })),

    setCartState: ({ cart, loading, error, openDrawer }) =>
      set((s) => ({
        cart: cart !== undefined ? cart : s.cart,
        cartLoading: loading !== undefined ? loading : s.cartLoading,
        cartError: error !== undefined ? error : s.cartError,
        isCartDrawerOpen: openDrawer !== undefined ? openDrawer : s.isCartDrawerOpen,
      })),

    setCartDrawerOpen: (open) => set({ isCartDrawerOpen: open }),

    registerScreenshotCapturers: ({ capture3D, capture2D }) =>
      set((s) => ({
        capture3DScreenshot: capture3D ?? s.capture3DScreenshot,
        capture2DScreenshot: capture2D ?? s.capture2DScreenshot,
      })),

    getConfigurationSchema: () => {
      const s = get();
      return {
        configId: s.configId,
        productId: s.productId,
        productName: s.productName,
        variant: s.variant,
        sections: s.sections,
        frame: s.frame,
        pricing: s.pricing,
        updatedAt: new Date().toISOString(),
      };
    },
  };
});
