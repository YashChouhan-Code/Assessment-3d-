import type { PanelStyle, SectionId } from './configuration';
import type { FabricTypeId, FrameGradeId, TentSizeId } from './product';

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
