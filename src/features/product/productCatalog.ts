import type { ProductDefinition } from '../../types/product';

export const CANOPY_COLOR_SWATCHES = [
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Obsidian Black', hex: '#18181B' },
  { name: 'Royal Blue', hex: '#1D4ED8' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Crimson Red', hex: '#DC2626' },
  { name: 'Forest Green', hex: '#15803D' },
  { name: 'Safety Orange', hex: '#EA580C' },
  { name: 'Golden Amber', hex: '#EAB308' },
  { name: 'Slate Grey', hex: '#475569' },
  { name: 'Teal Cyan', hex: '#0F766E' },
  { name: 'Purple Brand', hex: '#7E22CE' },
  { name: 'Sandstone', hex: '#D6D3D1' },
];

export const FRAME_COLOR_SWATCHES = [
  { name: 'Matte Black', hex: '#1F2937' },
  { name: 'Brushed Silver', hex: '#CBD5E1' },
  { name: 'Clean White', hex: '#F8FAFC' },
  { name: 'Charcoal Grey', hex: '#4B5563' },
  { name: 'Anodized Bronze', hex: '#785A3A' },
];

export const TEXT_FONT_FAMILIES = [
  { label: 'Inter (Modern Sans)', value: 'Inter, sans-serif' },
  { label: 'Montserrat (Bold Display)', value: 'Montserrat, sans-serif' },
  { label: 'Oswald (Condensed Athletic)', value: 'Oswald, sans-serif' },
  { label: 'Playfair Display (Serif)', value: '"Playfair Display", serif' },
];

export const PRODUCT_CATALOG: Record<string, ProductDefinition> = {
  'custom-canopy-10x10': {
    productId: 'custom-canopy-10x10',
    productName: '10x10 Custom Logo Canopy Tent',
    tagline:
      'Commercial-grade dye-sublimated pop-up event canopy with 360° custom branding and tool-free setup.',
    sizes: [
      {
        id: '10x10',
        label: '10x10 ft (Standard Event)',
        dimensionsLabel: "10' × 10' (100 sq ft)",
        modelPath: '/models/Tent_8_8.glb',
        modelScale: 1.25,
        shopifyVariantId: 'gid://shopify/ProductVariant/440100101',
        sku: 'MVP-CANOPY-10X10',
        note: 'Uses supplied Tent_8_8.glb scaled 1.25× to 10ft×10ft footprint.',
      },
      {
        id: '8x8',
        label: '8x8 ft (Compact Booth)',
        dimensionsLabel: "8' × 8' (64 sq ft)",
        modelPath: '/models/Tent_8_8.glb',
        modelScale: 1.0,
        shopifyVariantId: 'gid://shopify/ProductVariant/440100102',
        sku: 'MVP-CANOPY-8X8',
      },
      {
        id: '6.5x6.5',
        label: '6.5x6.5 ft (Pop-Up Kiosk)',
        dimensionsLabel: "6.5' × 6.5' (42 sq ft)",
        modelPath: '/models/Tent 6.5_6.5.glb',
        modelScale: 1.0,
        shopifyVariantId: 'gid://shopify/ProductVariant/440100103',
        sku: 'MVP-CANOPY-65X65',
      },
      {
        id: '5x5',
        label: '5x5 ft (Registration Pod)',
        dimensionsLabel: "5' × 5' (25 sq ft)",
        modelPath: '/models/Tent_5_5.glb',
        modelScale: 1.0,
        shopifyVariantId: 'gid://shopify/ProductVariant/440100104',
        sku: 'MVP-CANOPY-5X5',
      },
    ],
    fabrics: [
      {
        id: 'standard-600d',
        label: 'Standard 600D Polyester',
        description: 'Water-resistant, scratch-resistant dye-sublimated canopy fabric.',
        roughness: 0.78,
      },
      {
        id: 'pro-600d-uv',
        label: 'Pro 600D UV+PU Coated',
        description: 'Enhanced UV50+ fade protection with reinforced corner stitching.',
        roughness: 0.65,
      },
      {
        id: 'fire-retardant-cpai84',
        label: 'Fire-Retardant CPAI-84',
        description: 'Trade-show & indoor venue certified flame-retardant coated polyester.',
        roughness: 0.72,
      },
    ],
    frameGrades: [
      {
        id: 'standard-steel',
        label: 'Commercial Steel Frame',
        description: 'Powder-coated 40mm square steel legs with quick-release pull pins.',
        metalness: 0.45,
        roughness: 0.55,
      },
      {
        id: 'heavy-duty-hex-aluminum',
        label: 'Heavy-Duty 50mm Hex Aluminum',
        description: '6-sided commercial aluminum legs with lifetime frame warranty.',
        metalness: 0.78,
        roughness: 0.32,
      },
    ],
    surfaces: {
      roof: {
        id: 'roof',
        label: 'Canopy Roof',
        shortLabel: 'Roof',
        description: '4-slope pyramid canopy top (Front, Back, Left & Right slopes).',
        canvasWidth: 800,
        canvasHeight: 800,
        supportsPanelStyle: false,
        isProceduralWall: false,
      },
      frontValance: {
        id: 'frontValance',
        label: 'Front Valance',
        shortLabel: 'Valance',
        description: 'High-visibility front horizontal banner strip above the entrance.',
        canvasWidth: 960,
        canvasHeight: 170,
        supportsPanelStyle: false,
        isProceduralWall: false,
      },
      leftPanel: {
        id: 'leftPanel',
        label: 'Left Side Panel',
        shortLabel: 'Left Wall',
        description: 'Detachable left side wall curtain fitted between the frame legs.',
        canvasWidth: 800,
        canvasHeight: 560,
        supportsPanelStyle: true,
        isProceduralWall: true,
      },
      rightPanel: {
        id: 'rightPanel',
        label: 'Right Side Panel',
        shortLabel: 'Right Wall',
        description: 'Detachable right side wall curtain fitted between the frame legs.',
        canvasWidth: 800,
        canvasHeight: 560,
        supportsPanelStyle: true,
        isProceduralWall: true,
      },
      backPanel: {
        id: 'backPanel',
        label: 'Back Panel',
        shortLabel: 'Back Wall',
        description: 'Full-width rear backdrop wall fitted cleanly to the back frame.',
        canvasWidth: 800,
        canvasHeight: 560,
        supportsPanelStyle: true,
        isProceduralWall: true,
      },
    },
    canopyColors: CANOPY_COLOR_SWATCHES,
    frameColors: FRAME_COLOR_SWATCHES,
  },
};

export function getProductDefinition(productId?: string | null): ProductDefinition {
  if (productId && PRODUCT_CATALOG[productId]) {
    return PRODUCT_CATALOG[productId];
  }
  return PRODUCT_CATALOG['custom-canopy-10x10'];
}
