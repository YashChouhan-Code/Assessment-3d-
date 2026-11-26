import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
// Works identically whether running via tsx (server/src/utils) or compiled node (server/dist/utils)
export const SERVER_ROOT = path.resolve(currentDir, '../..');
export const REPO_ROOT = path.resolve(SERVER_ROOT, '..');
export const UPLOADS_DIR = path.join(SERVER_ROOT, 'src', 'uploads');
export const CLIENT_DIST_DIR = path.join(REPO_ROOT, 'dist');
