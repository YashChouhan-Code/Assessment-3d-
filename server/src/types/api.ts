export type SectionId = 'roof' | 'frontValance' | 'leftPanel' | 'rightPanel' | 'backPanel';
export type PanelStyle = 'none' | 'half' | 'full';
export type TentSizeId = '10x10' | '8x8' | '6.5x6.5' | '5x5';
export type FabricTypeId = 'standard-600d' | 'pro-600d-uv' | 'fire-retardant-cpai84';
export type FrameGradeId = 'standard-steel' | 'heavy-duty-hex-aluminum';

export interface SectionPricingSummary {
  sectionId: SectionId;
  visible: boolean;
  panelStyle?: PanelStyle;
  isCustomColor: boolean;
  logoCount: number;
  textCount: number;
}

export interface PricingRequest {
  productId: string;
  variant: {
    size: TentSizeId;
    fabric: FabricTypeId;
    frameGrade: FrameGradeId;
  };
  frame: {
    color: string;
    weightKit: boolean;
  };
  sections: SectionPricingSummary[];
}

export interface PricingLineItem {
  code: string;
  label: string;
  amount: number;
  category: 'base' | 'variant' | 'fabric' | 'hardware' | 'printing' | 'customization';
}

export interface PricingBreakdown {
  currency: string;
  basePrice: number;
  optionsPrice: number;
  customizationPrice: number;
  totalPrice: number;
  lineItems: PricingLineItem[];
  calculatedAt: string;
}

export interface ShopifyCartItem {
  lineId: string;
  configId: string;
  productId: string;
  productName: string;
  variantId: string;
  variantTitle: string;
  quantity: number;
  unitPrice: number;
  linePrice: number;
  currency: string;
  properties: Record<string, string>;
  previewImageUrl?: string;
  addedAt: string;
}

export interface ShopifyCartState {
  cartId: string;
  currency: string;
  itemCount: number;
  subtotal: number;
  items: ShopifyCartItem[];
  checkoutUrl: string;
  architectureNote: string;
}
