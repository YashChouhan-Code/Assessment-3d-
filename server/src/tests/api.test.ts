import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from '../index.js';

async function runTests() {
  const app = createApp();
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://localhost:${port}`;

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string };
    assert.equal(healthJson.status, 'ok');

    // 2. Pricing calculation (10x10 standard baseline)
    const basePriceRes = await fetch(`${baseUrl}/api/pricing/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: 'custom-canopy-10x10',
        variant: {
          size: '10x10',
          fabric: 'standard-600d',
          frameGrade: 'standard-steel',
        },
        frame: { color: '#1F2937', weightKit: false },
        sections: [
          { sectionId: 'roof', visible: true, isCustomColor: false, logoCount: 0, textCount: 0 },
          { sectionId: 'frontValance', visible: true, isCustomColor: false, logoCount: 0, textCount: 0 },
          { sectionId: 'leftPanel', visible: false, panelStyle: 'none', isCustomColor: false, logoCount: 0, textCount: 0 },
          { sectionId: 'rightPanel', visible: false, panelStyle: 'none', isCustomColor: false, logoCount: 0, textCount: 0 },
          { sectionId: 'backPanel', visible: false, panelStyle: 'none', isCustomColor: false, logoCount: 0, textCount: 0 },
        ],
      }),
    });
    assert.equal(basePriceRes.status, 200);
    const basePriceData = (await basePriceRes.json()) as {
      basePrice: number;
      optionsPrice: number;
      customizationPrice: number;
      totalPrice: number;
    };
    assert.equal(basePriceData.basePrice, 499);
    assert.equal(basePriceData.totalPrice, 499);

    // 3. Pricing calculation with custom logos, text, fabric upgrade, hex aluminum, and back wall
    const customPriceRes = await fetch(`${baseUrl}/api/pricing/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: 'custom-canopy-10x10',
        variant: {
          size: '10x10',
          fabric: 'pro-600d-uv',
          frameGrade: 'heavy-duty-hex-aluminum',
        },
        frame: { color: '#1F2937', weightKit: true },
        sections: [
          { sectionId: 'roof', visible: true, isCustomColor: true, logoCount: 1, textCount: 0 },
          { sectionId: 'frontValance', visible: true, isCustomColor: true, logoCount: 0, textCount: 1 },
          { sectionId: 'backPanel', visible: true, panelStyle: 'full', isCustomColor: false, logoCount: 1, textCount: 1 },
        ],
      }),
    });
    assert.equal(customPriceRes.status, 200);
    const customPriceData = (await customPriceRes.json()) as {
      basePrice: number;
      optionsPrice: number;
      customizationPrice: number;
      totalPrice: number;
    };
    // options: 75 (fabric) + 120 (hex frame) + 65 (weight kit) + 115 (back full wall) = 375
    assert.equal(customPriceData.optionsPrice, 375);
    // customization: roof(25+65+20=110) + frontValance(25+35+10=70) + backPanel(55+20+10=85) = 265
    assert.equal(customPriceData.customizationPrice, 265);
    assert.equal(customPriceData.totalPrice, 499 + 375 + 265);

    // 4. Mock Shopify Cart add & retrieve
    const cartRes = await fetch(`${baseUrl}/api/shopify/cart/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: 'custom-canopy-10x10',
        productName: '10x10 Custom Logo Canopy Tent',
        variantId: 'gid://shopify/ProductVariant/440100101',
        variantTitle: '10x10 ft / Pro 600D UV+PU',
        quantity: 2,
        properties: {
          'Configuration ID': 'CONFIG-TEST01',
          'Product Size': '10x10',
          'Roof Color': '#1D4ED8',
        },
        configuration: {
          configId: 'CONFIG-TEST01',
          productId: 'custom-canopy-10x10',
          variant: {
            size: '10x10',
            fabric: 'pro-600d-uv',
            frameGrade: 'heavy-duty-hex-aluminum',
          },
          frame: { color: '#1F2937', weightKit: true },
          sections: {
            roof: { color: '#1D4ED8', visible: true, elements: [{ type: 'logo', visible: true }] },
            frontValance: { color: '#1D4ED8', visible: true, elements: [{ type: 'text', visible: true }] },
            leftPanel: { color: '#FFFFFF', visible: false, panelStyle: 'none', elements: [] },
            rightPanel: { color: '#FFFFFF', visible: false, panelStyle: 'none', elements: [] },
            backPanel: { color: '#FFFFFF', visible: true, panelStyle: 'full', elements: [{ type: 'logo', visible: true }, { type: 'text', visible: true }] },
          },
        },
      }),
    });
    assert.equal(cartRes.status, 201);
    const cartData = (await cartRes.json()) as {
      cartId: string;
      itemCount: number;
      subtotal: number;
      items: Array<{ unitPrice: number }>;
    };
    assert.equal(cartData.itemCount, 2);
    assert.equal(cartData.items[0].unitPrice, 1139);
    assert.equal(cartData.subtotal, 2278);

    // 5. Configuration save & load
    const saveRes = await fetch(`${baseUrl}/api/configurations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ configId: 'CONFIG-TEST01', productId: 'custom-canopy-10x10' }),
    });
    assert.equal(saveRes.status, 201);
    const loadRes = await fetch(`${baseUrl}/api/configurations/CONFIG-TEST01`);
    assert.equal(loadRes.status, 200);

    console.log('ALL SERVER API TESTS PASSED!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Server API tests failed:', err);
  process.exit(1);
});
