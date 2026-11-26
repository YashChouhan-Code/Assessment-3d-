import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfiguratorShell } from '../components/configurator/ConfiguratorShell';
import { useConfiguratorStore } from '../store/configuratorStore';

export function ConfiguratorPage() {
  const [searchParams] = useSearchParams();
  const initProduct = useConfiguratorStore((s) => s.initProduct);

  useEffect(() => {
    const productParam = searchParams.get('product');
    if (productParam) {
      initProduct(productParam);
    }
  }, [searchParams, initProduct]);

  return <ConfiguratorShell embedMode={false} />;
}
