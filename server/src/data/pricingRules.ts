import type { FabricTypeId, FrameGradeId, SectionId, TentSizeId } from '../types/api.js';

export interface ProductPricingRuleSet {
  currency: string;
  sizeBasePrices: Record<TentSizeId, { label: string; price: number }>;
  fabricUpgrades: Record<FabricTypeId, { label: string; price: number }>;
  frameGradeUpgrades: Record<FrameGradeId, { label: string; price: number }>;
  weightKitPrice: number;
  customFrameColorPrice: number;
  wallPanelPricing: Record<'leftPanel' | 'rightPanel' | 'backPanel', { half: number; full: number; label: string }>;
  printingFees: {
    perPrintedSection: Record<SectionId, { label: string; price: number }>;
    perLogoFee: number;
    perTextFee: number;
    customColorFee: number;
  };
}

export const PRICING_RULES: Record<string, ProductPricingRuleSet> = {
  'custom-canopy-10x10': {
    currency: 'USD',
    sizeBasePrices: {
      '10x10': { label: '10x10 Custom Canopy Base Kit', price: 499 },
      '8x8': { label: '8x8 Custom Canopy Base Kit', price: 429 },
      '6.5x6.5': { label: '6.5x6.5 Custom Canopy Base Kit', price: 379 },
      '5x5': { label: '5x5 Custom Canopy Base Kit', price: 329 },
    },
    fabricUpgrades: {
      'standard-600d': { label: 'Standard 600D Polyester', price: 0 },
      'pro-600d-uv': { label: 'Pro 600D UV+PU Coated', price: 75 },
      'fire-retardant-cpai84': { label: 'Fire-Retardant CPAI-84 Certified', price: 110 },
    },
    frameGradeUpgrades: {
      'standard-steel': { label: 'Commercial Steel Frame', price: 0 },
      'heavy-duty-hex-aluminum': { label: 'Heavy-Duty 50mm Hex Aluminum', price: 120 },
    },
    weightKitPrice: 65,
    customFrameColorPrice: 35,
    wallPanelPricing: {
      leftPanel: { half: 55, full: 95, label: 'Left Side Wall Panel' },
      rightPanel: { half: 55, full: 95, label: 'Right Side Wall Panel' },
      backPanel: { half: 65, full: 115, label: 'Back Wall Panel' },
    },
    printingFees: {
      perPrintedSection: {
        roof: { label: 'Roof Dye-Sublimation Print Setup', price: 65 },
        frontValance: { label: 'Front Valance Print Setup', price: 35 },
        leftPanel: { label: 'Left Panel Print Setup', price: 45 },
        rightPanel: { label: 'Right Panel Print Setup', price: 45 },
        backPanel: { label: 'Back Panel Print Setup', price: 55 },
      },
      perLogoFee: 20,
      perTextFee: 10,
      customColorFee: 25,
    },
  },
};
