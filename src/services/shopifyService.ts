import { getProductDefinition } from '../features/product/productCatalog';
import type { ProductConfiguration, SectionId } from '../types/configuration';
import type {
  ShopifyAddToCartPayload,
  ShopifyCartResponse,
  ShopifyLineItemProperties,
} from '../types/shopify';
import { resolveApiUrl } from '../utils/apiUrl';

export interface ShopifyCartProvider {
  buildLineItemProperties(
    config: ProductConfiguration,
    previewImageRef?: string
  ): ShopifyLineItemProperties;
  addToCart(
    config: ProductConfiguration,
    quantity: number,
    cartId?: string,
    previewImageDataUrl?: string
  ): Promise<ShopifyCartResponse>;
  getCart(cartId: string): Promise<ShopifyCartResponse>;
  removeItem(cartId: string, lineId: string): Promise<ShopifyCartResponse>;
}

export class MockShopifyCartAdapter implements ShopifyCartProvider {
  buildLineItemProperties(
    config: ProductConfiguration,
    previewImageRef = 'generated-3d-snapshot'
  ): ShopifyLineItemProperties {
    const product = getProductDefinition(config.productId);
    const fabricLabel =
      product.fabrics.find((f) => f.id === config.variant.fabric)?.label ?? config.variant.fabric;
    const frameLabel =
      product.frameGrades.find((g) => g.id === config.variant.frameGrade)?.label ??
      config.variant.frameGrade;

    const printedSections = (Object.keys(config.sections) as SectionId[])
      .filter((id) => {
        const sec = config.sections[id];
        return sec.visible && sec.panelStyle !== 'none' && sec.elements.some((e) => e.visible);
      })
      .map((id) => config.sections[id].label);

    const hasLogos = (Object.values(config.sections)).some((s) =>
      s.elements.some((e) => e.visible && e.type === 'logo')
    );
    const hasText = (Object.values(config.sections)).some((s) =>
      s.elements.some((e) => e.visible && e.type === 'text')
    );

    const customizationSummary =
      hasLogos && hasText
        ? 'Custom Logo + Text'
        : hasLogos
          ? 'Custom Logo'
          : hasText
            ? 'Custom Text'
            : 'Solid Color / Standard';

    // Strip heavy base64 data URLs from compact JSON property if needed while preserving schema
    const compactConfig = {
      configId: config.configId,
      productId: config.productId,
      variant: config.variant,
      frame: config.frame,
      sections: Object.fromEntries(
        (Object.keys(config.sections) as SectionId[]).map((id) => [
          id,
          {
            color: config.sections[id].color,
            visible: config.sections[id].visible,
            panelStyle: config.sections[id].panelStyle,
            elements: config.sections[id].elements.map((el) => ({
              id: el.id,
              type: el.type,
              x: Number(el.x.toFixed(3)),
              y: Number(el.y.toFixed(3)),
              width: Number(el.width.toFixed(3)),
              height: Number(el.height.toFixed(3)),
              rotation: Math.round(el.rotation),
              ...(el.type === 'text' ? { text: el.text, color: el.color } : { filename: el.originalFilename }),
            })),
          },
        ])
      ),
    };

    return {
      'Configuration ID': config.configId,
      'Product Size': config.variant.size,
      'Fabric Grade': fabricLabel,
      'Frame Grade': frameLabel,
      'Roof Color': config.sections.roof.color,
      'Front Valance Color': config.sections.frontValance.color,
      'Customization': customizationSummary,
      'Printed Sections': printedSections.length > 0 ? printedSections.join(', ') : 'None',
      'Calculated Price': `$${config.pricing.totalPrice.toFixed(2)} ${config.pricing.currency}`,
      'Preview Image': previewImageRef,
      'Configuration Data': JSON.stringify(compactConfig),
    };
  }

  async addToCart(
    config: ProductConfiguration,
    quantity: number,
    cartId?: string,
    previewImageDataUrl?: string
  ): Promise<ShopifyCartResponse> {
    const product = getProductDefinition(config.productId);
    const sizeVariant =
      product.sizes.find((s) => s.id === config.variant.size) ?? product.sizes[0];
    const properties = this.buildLineItemProperties(config);

    const payload: ShopifyAddToCartPayload & { cartId?: string; productName: string; variantTitle: string; previewImageUrl?: string } = {
      cartId,
      productId: config.productId,
      productName: config.productName,
      variantId: sizeVariant.shopifyVariantId,
      variantTitle: `${sizeVariant.label} · ${config.variant.fabric}`,
      quantity,
      properties,
      configuration: config,
      previewImageUrl: previewImageDataUrl,
    };

    const res = await fetch(resolveApiUrl('/api/shopify/cart/add'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Shopify cart request failed (${res.status})`);
    }

    return (await res.json()) as ShopifyCartResponse;
  }

  async getCart(cartId: string): Promise<ShopifyCartResponse> {
    const res = await fetch(resolveApiUrl(`/api/shopify/cart/${encodeURIComponent(cartId)}`));
    if (!res.ok) {
      throw new Error(`Failed to fetch cart (${res.status})`);
    }
    return (await res.json()) as ShopifyCartResponse;
  }

  async removeItem(cartId: string, lineId: string): Promise<ShopifyCartResponse> {
    const res = await fetch(
      resolveApiUrl(`/api/shopify/cart/${encodeURIComponent(cartId)}/items/${encodeURIComponent(lineId)}`),
      { method: 'DELETE' }
    );
    if (!res.ok) {
      throw new Error(`Failed to remove cart item (${res.status})`);
    }
    return (await res.json()) as ShopifyCartResponse;
  }
}

export const shopifyService: ShopifyCartProvider = new MockShopifyCartAdapter();
