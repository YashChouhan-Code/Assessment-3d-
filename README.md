# 10x10 Custom Logo Canopy Tent — Interactive 3D & 2D Product Configurator

A full-stack, responsive 3D/2D product customization platform built with **React, TypeScript, Three.js (`@react-three/fiber`, `@react-three/drei`), Konva.js (`react-konva`), Zustand, Tailwind CSS, jsPDF, and Node.js / Express**.

---

## 1. Architecture Overview

### Core Data Flow (Single Source of Truth)
- **Centralized Zustand Store (`src/store/configuratorStore.ts`)**: Holds the canonical `ProductConfiguration` schema (variant selection, frame hardware, and independent `sections` for `roof`, `frontValance`, `leftPanel`, `rightPanel`, `backPanel`).
- **Normalized Coordinates (`0..1`)**: Every logo and text element stores normalized `(x, y, width, height, rotation)` coordinates relative to its surface, ensuring identical layout between the 2D Konva editor, 3D Three.js textures, and PDF spec sheet.
- **Real-Time 2D ↔ 3D Synchronization**:
  - `src/components/editor/SurfaceEditor2D.tsx` edits elements interactively via Konva `Stage` + `Transformer`.
  - `src/three/textures/surfaceTextureRenderer.ts` composites the active `roof` and `frontValance` designs onto a `2048×2048` `THREE.CanvasTexture` atlas mapped to the supplied GLB `fabric_Mat` UV coordinates, preserving the model's original `fabric_Mat_Normal`, `fabric_Mat_MetallicRoughness`, and subtle fabric seam luminance.
  - Procedural modular wall panels (`leftPanel`, `rightPanel`, `backPanel`) receive dedicated `1024×716` `THREE.CanvasTexture` maps and snap precisely to the GLB `leg` bounding box.

### Inspected 3D Model Geometry & Supplied Assets
All supplied `.glb` models are stored in `public/models/` and loaded lazily via `useGLTF`:
- `Tent_8_8.glb` (footprint `[-1.22, 1.22]`, 8ft×8ft in meters; scaled `1.25×` for the `10x10` variant and `1.0×` for `8x8`)
- `Tent 6.5_6.5.glb` (`6.5x6.5` variant)
- `Tent_5_5.glb` (`5x5` variant)

Each supplied GLB model contains:
- `fabric` (`Mesh`): Two primitives (`fabric_Mat` outer canopy top + 4 valances, `Inner_fabric` underside lining).
- `leg` / `leg5` (`Mesh`): 4 telescoping vertical legs (`Metal_mat`).
- `mechanism` / `mechanism3` (`Mesh`): Scissor truss roof frame (`Metal_mat`).

`src/three/loaders/tentModelAnalyzer.ts` inspects the loaded GLB scene at runtime to compute exact `frameBounds` (`eaveY`, `groundY`, `halfW`, `halfD`) and UV bounding boxes (`roofUv`, `frontValanceUv`).

---

## 2. Project Structure

```text
├── public/models/                 # Supplied .glb 3D canopy models
├── server/src/
│   ├── controllers/apiController.ts
│   ├── data/pricingRules.ts       # Backend pricing catalog & rules
│   ├── routes/apiRoutes.ts        # REST routes + Multer upload validation
│   ├── services/
│   │   ├── pricingService.ts      # Replaceable PricingProvider implementation
│   │   └── shopifyService.ts      # Mock Shopify Cart adapter
│   ├── tests/api.test.ts          # Automated Express API integration tests
│   └── index.ts
└── src/
    ├── components/
    │   ├── configurator/          # Sidebar, CenterWorkspace, ConfiguratorShell
    │   ├── editor/                # SurfaceEditor2D (Konva) & ElementToolbar
    │   └── pricing/               # SummaryPanel & ShopifyCartDrawer
    ├── features/
    │   ├── pdf/                   # jsPDF spec sheet generator
    │   └── product/               # Extensible product catalog & swatches
    ├── hooks/                     # useDynamicPricing, useEmbedMessaging
    ├── pages/                     # ConfiguratorPage (/) & EmbedPage (/embed/configurator)
    ├── services/                  # Pricing, Shopify, and Configuration API clients
    ├── store/                     # Zustand global configurator store + undo/redo
    ├── three/                     # GLB analyzer, CanvasTexture compositor, R3F scene
    └── types/                     # Shared TypeScript interfaces
```

---

## 3. Setup & Running Locally

### Prerequisites
- Node.js 20+ and npm 10+

### Installation
```bash
npm install
npm --prefix server install
```

### Environment Variables
Copy `.env.example` to `.env` if you want to override defaults:
```bash
cp .env.example .env
```
Variables:
- `VITE_API_BASE_URL` (default `http://localhost:4000`, Vite proxies `/api` and `/uploads` in dev)
- `VITE_ALLOWED_EMBED_ORIGINS` (comma-separated allowed parent origins for `postMessage`, e.g. `https://mystore.com`; defaults to `*` for local development)
- `VITE_SHOPIFY_STORE_DOMAIN` (demo Shopify store domain)
- `PORT` (Express backend port, default `4000`)
- `CORS_ORIGIN` (allowed CORS origins, default `http://localhost:5173`)
- `MAX_UPLOAD_SIZE_MB` (logo upload limit, default `5`)

### Development Server
Runs both the Vite React frontend (`http://localhost:5173`) and Express backend (`http://localhost:4000`):
```bash
npm run dev
```

---

## 4. Backend API Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/pricing/rules/:productId` | Retrieve raw pricing rules for a product |
| `POST` | `/api/pricing/calculate` | Compute dynamic `basePrice`, `optionsPrice`, `customizationPrice`, `totalPrice`, and `lineItems` |
| `POST` | `/api/assets/upload` | Multipart upload (`file`) validated for PNG/JPG/SVG up to 5 MB |
| `POST` | `/api/shopify/cart/add` | Recomputes authoritative backend price and adds item + line item properties to mock cart |
| `GET` | `/api/shopify/cart/:cartId` | Fetch mock Shopify cart state |
| `DELETE` | `/api/shopify/cart/:cartId/items/:lineId` | Remove a line item from mock cart |
| `POST` | `/api/configurations` | Save configuration snapshot JSON |
| `GET` | `/api/configurations/:configId` | Retrieve saved configuration snapshot |

---

## 5. Shopify Integration Architecture

Client-side code **must never override Shopify variant prices** directly in Storefront Cart requests. In this project:
- `src/services/shopifyService.ts` and `server/src/services/shopifyService.ts` implement a clean `ShopifyCartProvider` abstraction.
- Every customized item attaches structured **Line Item Properties** (`Configuration ID`, `Product Size`, `Fabric Grade`, `Frame Grade`, `Roof Color`, `Front Valance Color`, `Customization`, `Printed Sections`, `Calculated Price`, `Preview Image`, and `Configuration Data` JSON).
- **Production Upgrade Path**:
  1. **Add-On SKU Bundling**: Map each customization option (e.g., `PRINT_ROOF`, `PANEL_BACK_FULL`) to real hidden Shopify add-on variants and submit them together in `cartLinesAdd` with a shared `Configuration ID` bundle property.
  2. **Shopify Functions (Cart Transform)**: Use a Cart Transform Function to compute/verify dynamic bundle pricing server-side inside Shopify Checkout from line item attributes.
  3. **Draft Orders API**: For bespoke enterprise quotes, have the trusted backend create a Shopify Draft Order (`draftOrderCreate`) with verified line-item prices and redirect the customer to `invoiceUrl`.

---

## 6. Iframe Embed Mode

Embed the configurator into any storefront or CMS via `/embed/configurator`:

```html
<iframe
  src="https://your-domain.com/embed/configurator?product=custom-canopy-10x10"
  width="100%"
  height="900"
  frameborder="0">
</iframe>
```

- Query parameter `?product=custom-canopy-10x10` selects the product definition.
- Hides standalone header chrome for clean framing.
- Emits `postMessage` events (`READY`, `CONFIGURATION_CHANGED`, `ADD_TO_CART`, `CONFIGURATION_SNAPSHOT`) to allowed parent origins configured via `VITE_ALLOWED_EMBED_ORIGINS`.

---

## 7. Testing & Build

### Run Automated Backend API Tests
```bash
npm run test:api
```

### Type-Check & Build Frontend + Backend
```bash
npm run build
```

---

## 8. Deployment Instructions

### Option A: Single Full-Stack Service (Render / Railway / Fly.io)
Express automatically serves the compiled Vite `dist/` bundle (including `/embed/configurator` SPA fallback) alongside `/api` and `/uploads`:
1. **Build Command:** `npm install && npm --prefix server install && npm run build`
2. **Start Command:** `npm start`
3. **Environment Variables:** Set `PORT` (provided by platform), `CORS_ORIGIN=*` (or your domain), and leave `VITE_API_BASE_URL` unset (same-origin).

### Option B: Split Frontend (Vercel) + Backend (Render / Railway)
1. **Backend:** Deploy `server/` with build `npm install && npm run build`, start `npm start`, and `CORS_ORIGIN=https://your-frontend.vercel.app`.
2. **Frontend:** Deploy root project on Vercel (`vercel.json` handles SPA rewrites for `/embed/configurator`). Set `VITE_API_BASE_URL=https://your-backend.onrender.com` and `VITE_ALLOWED_EMBED_ORIGINS`.

---

## 9. Known Limitations & Engineering Notes

1. **Supplied GLB Geometry Scope**: The supplied `.glb` files (`Tent_8_8.glb`, `Tent 6.5_6.5.glb`, `Tent_5_5.glb`) contain the canopy top (`fabric`) and metal frame (`leg`, `mechanism`), without a dedicated `10x10` GLB or separate side/back wall curtain meshes.
   - **Solution Implemented**: The `10x10` variant loads `Tent_8_8.glb` scaled proportionally (`1.25×`), and full/half **Left, Right, and Back Wall Panels** are procedurally fitted to the GLB leg bounding box using matching `fabric_Mat` normal maps and live 2D `CanvasTexture` synchronization.
2. **Side & Back Valance UV Zones**: While `Roof` and `Front Valance` have independent artwork canvases mapped onto the GLB `fabric_Mat` UV atlas, the left/right/back valances share the canopy roof base color for visual continuity.
3. **Mock Persistence**: Uploaded files are stored locally on disk (`server/src/uploads`), and mock Shopify carts / saved configurations are kept in memory on the Express server (designed behind clean service interfaces for drop-in S3 + Redis/PostgreSQL replacement).
# Assessment-3d-
