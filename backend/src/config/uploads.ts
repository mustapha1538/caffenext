import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export function imageDirectory() {
  return process.env.UPLOAD_DIR ? resolve(process.env.UPLOAD_DIR)
    : fileURLToPath(new URL('../../storage/products', import.meta.url));
}
