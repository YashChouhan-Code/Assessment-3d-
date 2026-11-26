import { PRICING_RULES } from '../data/pricingRules.js';
import type { PricingBreakdown, PricingLineItem, PricingRequest } from '../types/api.js';

export interface PricingProvider {
  calculate(request: PricingRequest): Promise<PricingBreakdown>;
}

/**
 * Local rule-based pricing engine. Designed behind PricingProvider so it can be
 * replaced by an external ERP, Shopify Price Rules, or quoting microservice later.
 */
export class RuleBasedPricingService implements PricingProvider {
  async calculate(request: PricingRequest): Promise<PricingBreakdown> {
    const rules = PRICING_RULES[request.productId] ?? PRICING_RULES['custom-canopy-10x10'];
    const sizeRule = rules.sizeBasePrices[request.variant?.size] ?? rules.sizeBasePrices['10x10'];
    const fabricRule = rules.fabricUpgrades[request.variant?.fabric] ?? rules.fabricUpgrades['standard-600d'];
    const frameRule =
      rules.frameGradeUpgrades[request.variant?.frameGrade] ?? rules.frameGradeUpgrades['standard-steel'];

    const lineItems: PricingLineItem[] = [
      {
        code: `BASE_${request.variant?.size ?? '10x10'}`,
        label: sizeRule.label,
        amount: sizeRule.price,
        category: 'base',
      },
    ];

    let optionsPrice = 0;

    if (fabricRule.price > 0) {
      optionsPrice += fabricRule.price;
      lineItems.push({
        code: `FABRIC_${request.variant.fabric}`,
        label: fabricRule.label,
        amount: fabricRule.price,
        category: 'fabric',
      });
    }

    if (frameRule.price > 0) {
      optionsPrice += frameRule.price;
      lineItems.push({
        code: `FRAME_${request.variant.frameGrade}`,
        label: frameRule.label,
        amount: frameRule.price,
        category: 'hardware',
      });
    }

    if (request.frame?.weightKit) {
      optionsPrice += rules.weightKitPrice;
      lineItems.push({
        code: 'FRAME_WEIGHT_KIT',
        label: 'Heavy-Duty Sandbag & Stake Weight Kit (4pc)',
        amount: rules.weightKitPrice,
        category: 'hardware',
      });
    }

    const frameColorUpper = (request.frame?.color || '#1F2937').toUpperCase();
    if (frameColorUpper !== '#1F2937' && frameColorUpper !== '#CBD5E1') {
      optionsPrice += rules.customFrameColorPrice;
      lineItems.push({
        code: 'FRAME_CUSTOM_FINISH',
        label: 'Custom Powder-Coat Frame Finish',
        amount: rules.customFrameColorPrice,
        category: 'hardware',
      });
    }

    let customizationPrice = 0;
    const sections = Array.isArray(request.sections) ? request.sections : [];

    for (const sec of sections) {
      if (!sec.visible) continue;

      // Wall hardware / fabric panel addition
      if (
        (sec.sectionId === 'leftPanel' || sec.sectionId === 'rightPanel' || sec.sectionId === 'backPanel') &&
        sec.panelStyle &&
        sec.panelStyle !== 'none'
      ) {
        const panelRule = rules.wallPanelPricing[sec.sectionId];
        const panelCost = sec.panelStyle === 'full' ? panelRule.full : panelRule.half;
        optionsPrice += panelCost;
        lineItems.push({
          code: `PANEL_${sec.sectionId}_${sec.panelStyle}`.toUpperCase(),
          label: `${panelRule.label} (${sec.panelStyle === 'full' ? 'Full Wall' : 'Half Wall'})`,
          amount: panelCost,
          category: 'variant',
        });
      }

      if (sec.panelStyle === 'none') continue;

      const hasGraphics = sec.logoCount > 0 || sec.textCount > 0;

      if (sec.isCustomColor) {
        customizationPrice += rules.printingFees.customColorFee;
        lineItems.push({
          code: `COLOR_${sec.sectionId}`.toUpperCase(),
          label: `Custom Dye Color (${sec.sectionId})`,
          amount: rules.printingFees.customColorFee,
          category: 'customization',
        });
      }

      if (hasGraphics) {
        const printRule = rules.printingFees.perPrintedSection[sec.sectionId];
        if (printRule) {
          customizationPrice += printRule.price;
          lineItems.push({
            code: `PRINT_${sec.sectionId}`.toUpperCase(),
            label: printRule.label,
            amount: printRule.price,
            category: 'printing',
          });
        }
      }

      if (sec.logoCount > 0) {
        const logoTotal = sec.logoCount * rules.printingFees.perLogoFee;
        customizationPrice += logoTotal;
        lineItems.push({
          code: `LOGO_${sec.sectionId}`.toUpperCase(),
          label: `Custom Logo Print × ${sec.logoCount} (${sec.sectionId})`,
          amount: logoTotal,
          category: 'customization',
        });
      }

      if (sec.textCount > 0) {
        const textTotal = sec.textCount * rules.printingFees.perTextFee;
        customizationPrice += textTotal;
        lineItems.push({
          code: `TEXT_${sec.sectionId}`.toUpperCase(),
          label: `Custom Text Print × ${sec.textCount} (${sec.sectionId})`,
          amount: textTotal,
          category: 'customization',
        });
      }
    }

    const basePrice = sizeRule.price;
    const totalPrice = Number((basePrice + optionsPrice + customizationPrice).toFixed(2));

    return {
      currency: rules.currency,
      basePrice,
      optionsPrice,
      customizationPrice,
      totalPrice,
      lineItems,
      calculatedAt: new Date().toISOString(),
    };
  }
}

export const pricingService = new RuleBasedPricingService();
