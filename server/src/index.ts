import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import apiRoutes from './routes/apiRoutes.js';
import { CLIENT_DIST_DIR, UPLOADS_DIR } from './utils/paths.js';

export function createApp() {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN || '*';
  app.use(
    cors({
      origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true }));

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.use('/api', apiRoutes);

  // Serve built Vite frontend in single-service production deployments
  if (fs.existsSync(CLIENT_DIST_DIR)) {
    app.use(express.static(CLIENT_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next();
        return;
      }
      res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
    });
  }

  return app;
}

const isDirectRun =
  (process.argv[1] && path.resolve(process.argv[1]).endsWith(path.join('src', 'index.ts'))) ||
  (process.argv[1] && path.resolve(process.argv[1]).endsWith(path.join('dist', 'index.js')));

if (isDirectRun) {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`[canopy-server] Listening on http://localhost:${port}`);
  });
}
