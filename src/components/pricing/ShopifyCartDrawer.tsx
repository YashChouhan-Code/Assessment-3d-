import { ExternalLink, Info, ShoppingCart, Trash2, X } from 'lucide-react';
import { shopifyService } from '../../services/shopifyService';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { resolveApiUrl } from '../../utils/apiUrl';

export function ShopifyCartDrawer() {
  const cart = useConfiguratorStore((s) => s.cart);
  const isOpen = useConfiguratorStore((s) => s.isCartDrawerOpen);
  const setCartDrawerOpen = useConfiguratorStore((s) => s.setCartDrawerOpen);
  const setCartState = useConfiguratorStore((s) => s.setCartState);

  if (!isOpen || !cart) return null;

  const handleRemove = async (lineId: string) => {
    try {
      const updated = await shopifyService.removeItem(cart.cartId, lineId);
      setCartState({ cart: updated });
    } catch {
      // Ignore transient error
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-slate-900" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Mock Shopify Cart ({cart.itemCount})
              </h2>
              <p className="font-mono text-[11px] text-slate-500">{cart.cartId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {cart.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
              <p className="text-sm font-medium text-slate-600">Your mock Shopify cart is empty.</p>
            </div>
          ) : (
            cart.items.map((item) => (
              <div
                key={item.lineId}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
              >
                <div className="flex gap-3">
                  {item.previewImageUrl && (
                    <img
                      src={resolveApiUrl(item.previewImageUrl)}
                      alt={item.productName}
                      className="h-16 w-20 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-xs font-bold text-slate-900">
                        {item.productName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.lineId)}
                        className="text-slate-400 hover:text-rose-600"
                        title="Remove line item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600">{item.variantTitle}</p>
                    <p className="mt-1 text-xs font-bold text-slate-900">
                      Qty {item.quantity} × ${item.unitPrice.toFixed(2)} = $
                      {item.linePrice.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Shopify Line Item Properties */}
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Shopify Line Item Properties
                  </p>
                  <dl className="space-y-1 text-[11px]">
                    {Object.entries(item.properties)
                      .filter(([k]) => k !== 'Configuration Data')
                      .map(([key, value]) => (
                        <div key={key} className="flex justify-between gap-2">
                          <dt className="text-slate-500">{key}</dt>
                          <dd className="truncate font-medium text-slate-800">{value}</dd>
                        </div>
                      ))}
                  </dl>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[10px] font-semibold text-blue-600">
                      View Configuration Data JSON Property
                    </summary>
                    <pre className="mt-1.5 max-h-28 overflow-auto rounded bg-slate-900 p-2 font-mono text-[9px] text-slate-200">
                      {item.properties['Configuration Data']}
                    </pre>
                  </details>
                </div>
              </div>
            ))
          )}

          {/* Shopify Architecture Explanation */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-[11px] leading-relaxed text-blue-900">
            <p className="mb-1 flex items-center gap-1.5 font-bold">
              <Info className="h-3.5 w-3.5 shrink-0" />
              Shopify Pricing Integrity Architecture
            </p>
            <p>{cart.architectureNote}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Cart Subtotal</span>
            <span className="text-lg font-extrabold text-slate-900">
              ${cart.subtotal.toFixed(2)} {cart.currency}
            </span>
          </div>
          <a
            href={cart.checkoutUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              e.preventDefault();
              alert(
                `Mock Shopify Checkout Ready!\n\nCart ID: ${cart.cartId}\nSubtotal: $${cart.subtotal.toFixed(2)} ${cart.currency}\n\nIn production, this redirects to Shopify Storefront cart.checkoutUrl with verified variant + add-on SKUs or Draft Order checkout.`
              );
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <span>Proceed to Mock Shopify Checkout</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
