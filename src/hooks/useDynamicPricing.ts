import { useCallback, useEffect } from 'react';
import { calculateDynamicPricing } from '../services/pricingService';
import { useConfiguratorStore } from '../store/configuratorStore';

/**
 * Automatically recalculates dynamic pricing from the backend API whenever
 * variant, frame, or section customizations change.
 */
export function useDynamicPricing() {
  const productId = useConfiguratorStore((s) => s.productId);
  const variant = useConfiguratorStore((s) => s.variant);
  const frame = useConfiguratorStore((s) => s.frame);
  const sections = useConfiguratorStore((s) => s.sections);
  const setPricingState = useConfiguratorStore((s) => s.setPricingState);

  const recalculate = useCallback(async () => {
    setPricingState({ loading: true, error: null });
    try {
      const pricing = await calculateDynamicPricing({
        productId,
        variant,
        frame,
        sections,
      });
      setPricingState({ pricing, loading: false, error: null });
    } catch (error) {
      setPricingState({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : 'Unable to reach pricing server.',
      });
    }
  }, [productId, variant, frame, sections, setPricingState]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void recalculate();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [recalculate]);

  return { recalculate };
}
