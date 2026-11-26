import { Check, Code, ExternalLink, ShoppingBag, SlidersHorizontal, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { useDynamicPricing } from '../../hooks/useDynamicPricing';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { ShopifyCartDrawer } from '../pricing/ShopifyCartDrawer';
import { SummaryPanel } from '../pricing/SummaryPanel';
import { CenterWorkspace } from './CenterWorkspace';
import { CustomizationSidebar } from './CustomizationSidebar';

interface ConfiguratorShellProps {
  embedMode?: boolean;
}

export function ConfiguratorShell({ embedMode = false }: ConfiguratorShellProps) {
  const { recalculate } = useDynamicPricing();
  const [mobileTab, setMobileTab] = useState<'customize' | 'summary'>('customize');
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const productName = useConfiguratorStore((s) => s.productName);
  const productId = useConfiguratorStore((s) => s.productId);
  const cart = useConfiguratorStore((s) => s.cart);
  const setCartDrawerOpen = useConfiguratorStore((s) => s.setCartDrawerOpen);

  const handleCopyEmbedSnippet = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
    const snippet = `<iframe\n  src="${origin}/embed/configurator?product=${productId}"\n  width="100%"\n  height="900"\n  frameborder="0">\n</iframe>`;
    void navigator.clipboard?.writeText(snippet);
    setCopiedEmbed(true);
    window.setTimeout(() => setCopiedEmbed(false), 2500);
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50">
      {/* Standalone Top Header (hidden in iframe embed mode) */}
      {!embedMode && (
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 lg:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-extrabold text-white">
              CT
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">{productName}</h1>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Interactive 3D &amp; 2D Custom Dye-Sublimation Studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyEmbedSnippet}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
            >
              {copiedEmbed ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied Iframe</span>
                </>
              ) : (
                <>
                  <Code className="h-3.5 w-3.5" />
                  <span>Copy Embed Code</span>
                </>
              )}
            </button>

            <a
              href={`/embed/configurator?product=${productId}`}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 md:inline-flex"
            >
              <span>Embed Preview</span>
              <ExternalLink className="h-3 w-3" />
            </a>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              disabled={!cart}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-45"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Cart ({cart?.itemCount ?? 0})</span>
            </button>
          </div>
        </header>
      )}

      {/* Desktop 3-Column Layout (lg+) */}
      <div className="hidden min-h-0 flex-1 lg:grid lg:grid-cols-[320px_1fr_320px] xl:grid-cols-[340px_1fr_330px]">
        <div className="min-h-0">
          <CustomizationSidebar />
        </div>
        <div className="min-h-0">
          <CenterWorkspace />
        </div>
        <div className="min-h-0">
          <SummaryPanel onRetryPricing={recalculate} embedMode={embedMode} />
        </div>
      </div>

      {/* Tablet & Mobile Responsive Layout (<lg) */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:hidden">
        <div className="h-[60vh] min-h-[420px] shrink-0 border-b border-slate-200">
          <CenterWorkspace />
        </div>

        <div className="sticky top-0 z-20 flex border-b border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setMobileTab('customize')}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-bold ${
              mobileTab === 'customize'
                ? 'border-b-2 border-slate-900 text-slate-900'
                : 'text-slate-500'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Customize Sections</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('summary')}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-bold ${
              mobileTab === 'summary'
                ? 'border-b-2 border-slate-900 text-slate-900'
                : 'text-slate-500'
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5" />
            <span>Summary &amp; Checkout</span>
          </button>
        </div>

        <div className="flex-1">
          {mobileTab === 'customize' ? (
            <CustomizationSidebar />
          ) : (
            <SummaryPanel onRetryPricing={recalculate} embedMode={embedMode} />
          )}
        </div>
      </div>

      <ShopifyCartDrawer />
    </div>
  );
}
