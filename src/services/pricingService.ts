import type { ProductConfiguration, SectionId } from '../types/configuration';
import type { PricingBreakdown, PricingRequest } from '../types/pricing';
import { resolveApiUrl } from '../utils/apiUrl';

export async function calculateDynamicPricing(
  config: Pick<ProductConfiguration, 'productId' | 'variant' | 'frame' | 'sections'>
): Promise<PricingBreakdown> {
  const sectionsPayload = (Object.keys(config.sections) as SectionId[]).map((sectionId) => {
    const sec = config.sections[sectionId];
    const visibleElements = sec.elements.filter((el) => el.visible);
    return {
      sectionId,
      visible: sec.visible,
      panelStyle: sec.panelStyle,
      isCustomColor: sec.color.toUpperCase() !== '#FFFFFF',
      logoCount: visibleElements.filter((el) => el.type === 'logo').length,
      textCount: visibleElements.filter((el) => el.type === 'text').length,
    };
  });

  const payload: PricingRequest = {
    productId: config.productId,
    variant: config.variant,
    frame: {
      color: config.frame.color,
      weightKit: config.frame.weightKit,
    },
    sections: sectionsPayload,
  };

  const response = await fetch(resolveApiUrl('/api/pricing/calculate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `Pricing API error (${response.status})`);
  }

  return (await response.json()) as PricingBreakdown;
}

export interface UploadedAssetResult {
  assetId: string;
  filename: string;
  originalFilename: string;
  mimeType: string;
  size: number;
  url: string;
}

export async function uploadLogoAsset(file: File): Promise<UploadedAssetResult> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(resolveApiUrl('/api/assets/upload'), {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `Asset upload failed (${response.status})`);
  }

  return (await response.json()) as UploadedAssetResult;
}
