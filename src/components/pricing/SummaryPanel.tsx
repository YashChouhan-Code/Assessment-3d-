import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  FileDown,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import { generateConfigurationPdf } from '../../features/pdf/generateConfigurationPdf';
import { getProductDefinition } from '../../features/product/productCatalog';
import { getAllowedTargetOrigin } from '../../hooks/useEmbedMessaging';
import { saveConfigurationSnapshot } from '../../services/configurationService';
import { shopifyService } from '../../services/shopifyService';
import { useConfiguratorStore } from '../../store/configuratorStore';
import type { SectionId } from '../../types/configuration';

interface SummaryPanelProps {
  onRetryPricing: () => void;
  embedMode?: boolean;
}

export function SummaryPanel({ onRetryPricing, embedMode = false }: SummaryPanelProps) {
  const [quantity, setQuantity] = useState(1);
  const [showLineItems, setShowLineItems] = useState(true);
  const [showJsonModal, setShowJsonModal] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const configId = useConfiguratorStore((s) => s.configId);
  const productId = useConfiguratorStore((s) => s.productId);
  const variant = useConfiguratorStore((s) => s.variant);
  const sections = useConfiguratorStore((s) => s.sections);
  const pricing = useConfiguratorStore((s) => s.pricing);
  const pricingLoading = useConfiguratorStore((s) => s.pricingLoading);
  const pricingError = useConfiguratorStore((s) => s.pricingError);
  const cart = useConfiguratorStore((s) => s.cart);
  const cartLoading = useConfiguratorStore((s) => s.cartLoading);
  const cartError = useConfiguratorStore((s) => s.cartError);
  const capture3DScreenshot = useConfiguratorStore((s) => s.capture3DScreenshot);

  const setActiveTarget = useConfiguratorStore((s) => s.setActiveTarget);
  const setCartState = useConfiguratorStore((s) => s.setCartState);
  const setCartDrawerOpen = useConfiguratorStore((s) => s.setCartDrawerOpen);
  const resetConfiguration = useConfiguratorStore((s) => s.resetConfiguration);
  const getConfigurationSchema = useConfiguratorStore((s) => s.getConfigurationSchema);

  const product = getProductDefinition(productId);
  const sizeObj = product.sizes.find((s) => s.id === variant.size);

  const handleAddToCart = async () => {
    setCartState({ loading: true, error: null });
    try {
      const config = getConfigurationSchema();
      const snapshot3D = capture3DScreenshot?.() ?? undefined;

      // Save snapshot to backend store cleanly (best-effort)
      void saveConfigurationSnapshot(config).catch(() => {});

      const updatedCart = await shopifyService.addToCart(
        config,
        quantity,
        cart?.cartId,
        snapshot3D
      );

      setCartState({ cart: updatedCart, loading: false, error: null, openDrawer: true });

      if (embedMode && window.parent !== window) {
        window.parent.postMessage(
          {
            source: 'canopy-configurator',
            type: 'ADD_TO_CART',
            payload: updatedCart,
          },
          getAllowedTargetOrigin()
        );
      }
    } catch (err) {
      setCartState({
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to add to Shopify cart.',
      });
    }
  };

  const handleDownloadPdf = async () => {
    setPdfGenerating(true);
    try {
      const config = getConfigurationSchema();
      const snapshot3D = capture3DScreenshot?.() ?? null;
      await generateConfigurationPdf(config, snapshot3D);
      setToastMsg('PDF Spec Sheet downloaded');
      window.setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setPdfGenerating(false);
    }
  };

  const sectionIds: SectionId[] = [
    'roof',
    'frontValance',
    'leftPanel',
    'rightPanel',
    'backPanel',
  ];

  return (
    <aside className="flex flex-col border-l border-slate-200 bg-white lg:h-full lg:overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Configuration Summary
          </p>
          <p className="font-mono text-xs font-bold text-slate-900">{configId}</p>
        </div>
        <div className="flex items-center gap-1">
          {embedMode && cart && cart.itemCount > 0 && (
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
            >
              <ShoppingBag className="h-3 w-3" />
              <span>{cart.itemCount}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowJsonModal((v) => !v)}
            title="Inspect Configuration JSON"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <Code2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetConfiguration}
            title="Reset all customizations"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Dynamic Pricing Card */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold text-slate-600">Estimated Total</span>
            <div className="flex items-center gap-2">
              {pricingLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />}
              <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                ${pricing.totalPrice.toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-slate-500">{pricing.currency}</span>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-slate-200/80 pt-2.5 text-center">
            <div className="rounded-md bg-white px-2 py-1.5 shadow-2xs">
              <p className="text-[10px] text-slate-500">Base</p>
              <p className="text-xs font-bold text-slate-900">${pricing.basePrice}</p>
            </div>
            <div className="rounded-md bg-white px-2 py-1.5 shadow-2xs">
              <p className="text-[10px] text-slate-500">Options</p>
              <p className="text-xs font-bold text-slate-900">${pricing.optionsPrice}</p>
            </div>
            <div className="rounded-md bg-white px-2 py-1.5 shadow-2xs">
              <p className="text-[10px] text-slate-500">Custom</p>
              <p className="text-xs font-bold text-slate-900">${pricing.customizationPrice}</p>
            </div>
          </div>

          {pricingError && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
              <span className="flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {pricingError}
              </span>
              <button
                type="button"
                onClick={onRetryPricing}
                className="inline-flex items-center gap-1 font-semibold underline"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}

          {pricing.lineItems.length > 0 && (
            <div className="mt-2.5">
              <button
                type="button"
                onClick={() => setShowLineItems((v) => !v)}
                className="flex w-full items-center justify-between text-[11px] font-semibold text-slate-600 hover:text-slate-900"
              >
                <span>Price Breakdown ({pricing.lineItems.length} items)</span>
                {showLineItems ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
              {showLineItems && (
                <ul className="mt-2 space-y-1 border-t border-slate-200/80 pt-2">
                  {pricing.lineItems.map((item) => (
                    <li
                      key={item.code}
                      className="flex items-center justify-between gap-2 text-[11px] text-slate-600"
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="shrink-0 font-semibold text-slate-800">
                        ${item.amount.toFixed(0)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Section-by-Section Summary */}
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Active Sections
          </h3>
          <div className="space-y-1.5">
            {sectionIds.map((id) => {
              const sec = sections[id];
              const visibleEls = sec.elements.filter((e) => e.visible);
              const logoCount = visibleEls.filter((e) => e.type === 'logo').length;
              const textCount = visibleEls.filter((e) => e.type === 'text').length;
              const statusText = !sec.visible || sec.panelStyle === 'none'
                ? 'Open / Hidden'
                : sec.panelStyle === 'half'
                  ? 'Half Wall'
                  : sec.panelStyle === 'full'
                    ? 'Full Wall'
                    : 'Active';

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTarget(id)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-4 w-4 shrink-0 rounded-md border border-black/15 shadow-2xs"
                      style={{ backgroundColor: sec.color }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {sec.label}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {statusText}
                        {logoCount > 0 ? ` · ${logoCount} logo` : ''}
                        {textCount > 0 ? ` · ${textCount} text` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {sec.color.toUpperCase()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Variant Metadata Pill */}
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-[11px] text-slate-600 space-y-1">
          <div className="flex justify-between">
            <span>Variant SKU</span>
            <span className="font-mono font-semibold text-slate-900">{sizeObj?.sku}</span>
          </div>
          <div className="flex justify-between">
            <span>Shopify Variant ID</span>
            <span className="font-mono text-[10px] text-slate-500">
              {sizeObj?.shopifyVariantId.split('/').pop()}
            </span>
          </div>
        </div>

        {showJsonModal && (
          <div className="rounded-lg border border-slate-300 bg-slate-900 p-3 text-[10px] text-slate-100">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-semibold text-emerald-400">Live Configuration JSON</span>
              <button
                type="button"
                onClick={() => setShowJsonModal(false)}
                className="text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <pre className="max-h-48 overflow-auto font-mono leading-relaxed">
              {JSON.stringify(getConfigurationSchema(), null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
        {cartError && (
          <p className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
            {cartError}
          </p>
        )}
        {toastMsg && (
          <p className="flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {toastMsg}
          </p>
        )}

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-300 bg-white">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-2.5 py-2 text-xs font-bold text-slate-600 hover:text-slate-900"
            >
              -
            </button>
            <span className="w-7 text-center text-xs font-bold text-slate-900">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(99, q + 1))}
              className="px-2.5 py-2 text-xs font-bold text-slate-600 hover:text-slate-900"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={cartLoading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
          >
            {cartLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingBag className="h-4 w-4" />
            )}
            <span>{cartLoading ? 'Adding…' : 'Add to Shopify Cart'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={pdfGenerating}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-100 disabled:opacity-50"
        >
          {pdfGenerating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileDown className="h-3.5 w-3.5" />
          )}
          <span>{pdfGenerating ? 'Generating PDF…' : 'Download PDF Spec Sheet'}</span>
        </button>
      </div>
    </aside>
  );
}
