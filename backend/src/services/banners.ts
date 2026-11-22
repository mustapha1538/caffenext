import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { StoreSettings } from '../models/store-settings.js';
import { imageDirectory } from '../config/uploads.js';
import { HttpError } from '../utils/http-error.js';

// Home page carousel banners, managed by the administrator (up to 6, in display order).
const bannerInput = z.object({
  url: z.string().trim().regex(/^\/uploads\/[a-f0-9-]{36}\.webp$/),
  alt: z.string().trim().max(200).default(''),
  // Only links inside the shop (e.g. "/shop?group=machines"), never another website.
  link: z.string().trim().max(300).regex(/^(?:\/(?!\/)[^\s]*)?$/).default(''),
}).strict();
export const bannersInput = z.object({ banners: z.array(bannerInput).max(6) }).strict();

export async function getBanners() {
  const settings = await StoreSettings.findById('store');
  return (settings?.banners ?? []).map(banner => ({ url: banner.url, alt: banner.alt, link: banner.link }));
}

export async function saveBanners(body: unknown) {
  const { banners } = bannersInput.parse(body);
  for (const banner of banners) {
    try { await access(join(imageDirectory(), banner.url.slice('/uploads/'.length))); }
    catch { throw new HttpError(400, 'Une image de bannière est introuvable sur cet ordinateur. Ajoutez-la à nouveau.'); }
  }
  const settings = await StoreSettings.findById('store');
  if (!settings) throw new HttpError(503, 'Configurez d’abord la boutique (frais de livraison) avant d’ajouter des bannières.');
  settings.set('banners', banners);
  await settings.save();
  return getBanners();
}
