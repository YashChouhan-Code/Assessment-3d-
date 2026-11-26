import type { ProductConfiguration } from '../types/configuration';
import { resolveApiUrl } from '../utils/apiUrl';

export async function saveConfigurationSnapshot(
  config: ProductConfiguration
): Promise<{ configId: string; savedAt: string }> {
  const res = await fetch(resolveApiUrl('/api/configurations'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!res.ok) {
    throw new Error(`Failed to save configuration (${res.status})`);
  }
  return (await res.json()) as { configId: string; savedAt: string };
}
