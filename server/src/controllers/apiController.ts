import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { PRICING_RULES } from '../data/pricingRules.js';
import { pricingService } from '../services/pricingService.js';
import { shopifyCartService, type AddToCartInput } from '../services/shopifyService.js';
import type { PricingRequest } from '../types/api.js';
import { UPLOADS_DIR } from '../utils/paths.js';

// In-memory configuration snapshot store (replaceable with Redis/PostgreSQL)
const savedConfigurations = new Map<string, Record<string, unknown>>();

export const getHealth = (_req: Request, res: Response): void => {
  res.json({
    status: 'ok',
    service: 'canopy-configurator-api',
    timestamp: new Date().toISOString(),
  });
};

export const getPricingRules = (req: Request, res: Response): void => {
  const productId = String(req.params.productId || '');
  const rules = PRICING_RULES[productId];
  if (!rules) {
    res.status(404).json({ error: `Unknown productId: ${productId}` });
    return;
  }
  res.json({ productId, rules });
};

export const calculatePricing = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body as PricingRequest;
    if (!body || !body.productId || !body.variant) {
      res.status(400).json({ error: 'Invalid pricing payload: productId and variant are required.' });
      return;
    }
    const breakdown = await pricingService.calculate(body);
    res.json(breakdown);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to calculate pricing';
    res.status(500).json({ error: message });
  }
};

export const uploadAsset = (req: Request, res: Response): void => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'No valid image file uploaded (allowed: PNG, JPG, SVG up to 5MB).' });
    return;
  }

  const assetId = `asset-${uuidv4().slice(0, 8)}`;
  const publicPath = `/uploads/${file.filename}`;

  res.status(201).json({
    assetId,
    filename: file.filename,
    originalFilename: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    url: publicPath,
  });
};

export const addToShopifyCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body as AddToCartInput;
    if (!body || !body.productId || !body.variantId || !body.configuration) {
      res.status(400).json({ error: 'Invalid Shopify cart payload.' });
      return;
    }

    // Persist preview image if passed as data URL so cart item has a persistent local ref
    let previewImageUrl = body.previewImageUrl;
    if (previewImageUrl && previewImageUrl.startsWith('data:image/png;base64,')) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const fileName = `preview-${body.configuration.configId}-${Date.now()}.png`;
      const base64Data = previewImageUrl.replace(/^data:image\/png;base64,/, '');
      fs.writeFileSync(path.join(UPLOADS_DIR, fileName), Buffer.from(base64Data, 'base64'));
      previewImageUrl = `/uploads/${fileName}`;
    }

    const cart = await shopifyCartService.addToCart({
      ...body,
      previewImageUrl,
    });
    res.status(201).json(cart);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to add item to mock Shopify cart';
    res.status(500).json({ error: message });
  }
};

export const getShopifyCart = (req: Request, res: Response): void => {
  const cartId = String(req.params.cartId || '');
  const cart = shopifyCartService.getCart(cartId);
  res.json(cart);
};

export const removeShopifyCartItem = (req: Request, res: Response): void => {
  const cartId = String(req.params.cartId || '');
  const lineId = String(req.params.lineId || '');
  const cart = shopifyCartService.removeItem(cartId, lineId);
  res.json(cart);
};

export const saveConfiguration = (req: Request, res: Response): void => {
  const body = req.body as Record<string, unknown>;
  if (!body || typeof body.configId !== 'string') {
    res.status(400).json({ error: 'Configuration payload with configId is required.' });
    return;
  }
  savedConfigurations.set(body.configId, {
    ...body,
    savedAt: new Date().toISOString(),
  });
  res.status(201).json({ configId: body.configId, savedAt: new Date().toISOString() });
};

export const getConfiguration = (req: Request, res: Response): void => {
  const configId = String(req.params.configId || '');
  const config = savedConfigurations.get(configId);
  if (!config) {
    res.status(404).json({ error: `Configuration ${configId} not found.` });
    return;
  }
  res.json(config);
};
