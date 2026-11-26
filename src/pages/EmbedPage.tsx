import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfiguratorShell } from '../components/configurator/ConfiguratorShell';
import { useEmbedMessaging } from '../hooks/useEmbedMessaging';
import { useConfiguratorStore } from '../store/configuratorStore';

export function EmbedPage() {
  const [searchParams] = useSearchParams();
  const initProduct = useConfiguratorStore((s) => s.initProduct);

  useEffect(() => {
    const productParam = searchParams.get('product') || 'custom-canopy-10x10';
    initProduct(productParam);
  }, [searchParams, initProduct]);

  useEmbedMessaging(true);

  return <ConfiguratorShell embedMode />;
}
