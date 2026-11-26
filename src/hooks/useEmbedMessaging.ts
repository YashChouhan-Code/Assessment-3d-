import { useEffect } from 'react';
import { useConfiguratorStore } from '../store/configuratorStore';

export function getAllowedTargetOrigin(): string {
  const configured = (import.meta.env.VITE_ALLOWED_EMBED_ORIGINS || '*').trim();
  if (!configured || configured === '*') return '*';

  // Use document.referrer origin if it matches the allowlist
  if (typeof document !== 'undefined' && document.referrer) {
    try {
      const refOrigin = new URL(document.referrer).origin;
      const allowlist = configured.split(',').map((o: string) => o.trim());
      if (allowlist.includes(refOrigin)) return refOrigin;
    } catch {
      // Ignore malformed referrer
    }
  }
  return configured.split(',')[0].trim();
}

function isOriginAllowed(origin: string): boolean {
  const configured = (import.meta.env.VITE_ALLOWED_EMBED_ORIGINS || '*').trim();
  if (!configured || configured === '*') return true;
  const allowlist = configured.split(',').map((o: string) => o.trim());
  return allowlist.includes(origin);
}

/**
 * Enables safe iframe communication with a host storefront via window.postMessage.
 */
export function useEmbedMessaging(enabled: boolean) {
  const configId = useConfiguratorStore((s) => s.configId);
  const productId = useConfiguratorStore((s) => s.productId);
  const variant = useConfiguratorStore((s) => s.variant);
  const sections = useConfiguratorStore((s) => s.sections);
  const frame = useConfiguratorStore((s) => s.frame);
  const pricing = useConfiguratorStore((s) => s.pricing);
  const getConfigurationSchema = useConfiguratorStore((s) => s.getConfigurationSchema);

  // Notify parent iframe host that the embed configurator is ready
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || window.parent === window) return;
    const targetOrigin = getAllowedTargetOrigin();
    window.parent.postMessage(
      {
        source: 'canopy-configurator',
        type: 'READY',
        payload: { productId, configId },
      },
      targetOrigin
    );
  }, [enabled, productId, configId]);

  // Broadcast live configuration updates to parent host
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || window.parent === window) return;
    const targetOrigin = getAllowedTargetOrigin();
    window.parent.postMessage(
      {
        source: 'canopy-configurator',
        type: 'CONFIGURATION_CHANGED',
        payload: getConfigurationSchema(),
      },
      targetOrigin
    );
  }, [enabled, variant, sections, frame, pricing, getConfigurationSchema]);

  // Listen for host commands (e.g., REQUEST_CONFIGURATION) with strict origin checking
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const onMessage = (event: MessageEvent) => {
      if (!isOriginAllowed(event.origin)) return;
      const data = event.data as { type?: string } | undefined;
      if (data?.type === 'REQUEST_CONFIGURATION' && window.parent !== window) {
        window.parent.postMessage(
          {
            source: 'canopy-configurator',
            type: 'CONFIGURATION_SNAPSHOT',
            payload: getConfigurationSchema(),
          },
          event.origin
        );
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [enabled, getConfigurationSchema]);
}
