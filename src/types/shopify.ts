import type { ProductConfiguration } from './configuration';

export interface ShopifyLineItemProperties {
  'Configuration ID': string;
  'Product Size': string;
  'Fabric Grade': string;
  'Frame Grade': string;
  'Roof Color': string;
  'Front Valance Color': string;
  'Customization': string;
  'Printed Sections': string;
  'Calculated Price': string;
  'Preview Image': string;
  'Configuration Data': string;
}

export interface ShopifyAddToCartPayload {
  productId: string;
  variantId: string;
  quantity: number;
  properties: ShopifyLineItemProperties;
  configuration: ProductConfiguration;
  previewImageDataUrl?: string;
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
  properties: ShopifyLineItemProperties;
  previewImageUrl?: string;
  addedAt: string;
}

export interface ShopifyCartResponse {
  cartId: string;
  currency: string;
  itemCount: number;
  subtotal: number;
  items: ShopifyCartItem[];
  checkoutUrl: string;
  architectureNote: string;
}
