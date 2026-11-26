import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import {
  addToShopifyCart,
  calculatePricing,
  getConfiguration,
  getHealth,
  getPricingRules,
  getShopifyCart,
  removeShopifyCartItem,
  saveConfiguration,
  uploadAsset,
} from '../controllers/apiController.js';
import { UPLOADS_DIR } from '../utils/paths.js';

const router = Router();

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/svg+xml',
]);

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.svg']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
  },
});

const maxUploadMb = Number(process.env.MAX_UPLOAD_SIZE_MB || '5');

const upload = multer({
  storage,
  limits: {
    fileSize: maxUploadMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Only PNG, JPG, and SVG files are allowed.'));
    }
  },
});

router.get('/health', getHealth);
router.get('/pricing/rules/:productId', getPricingRules);
router.post('/pricing/calculate', calculatePricing);

router.post('/assets/upload', (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'File upload failed.' });
      return;
    }
    next();
  });
}, uploadAsset);

router.post('/shopify/cart/add', addToShopifyCart);
router.get('/shopify/cart/:cartId', getShopifyCart);
router.delete('/shopify/cart/:cartId/items/:lineId', removeShopifyCartItem);

router.post('/configurations', saveConfiguration);
router.get('/configurations/:configId', getConfiguration);

export default router;
