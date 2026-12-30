import { StoreSettings } from '../models/store-settings.js';
import { contactSchema } from '../validators/auth.js';
import { HttpError } from '../utils/http-error.js';

const DEFAULT_NUMBER = '212680801027';
const DEFAULT_MESSAGE = 'Bonjour, j’ai une question sur un produit MACHINEXT.';

// Store contact details (WhatsApp) shown on the storefront, editable from the admin Settings page.
export async function getContact() {
  const settings = await StoreSettings.findById('store');
  return {
    whatsappNumber: settings?.whatsappNumber ?? DEFAULT_NUMBER,
    whatsappMessage: settings?.whatsappMessage ?? DEFAULT_MESSAGE,
  };
}

export async function saveContact(body: unknown) {
  const input = contactSchema.parse(body);
  const settings = await StoreSettings.findById('store');
  if (!settings) throw new HttpError(503, 'Configurez d’abord la boutique (frais de livraison).');
  settings.set('whatsappNumber', input.whatsappNumber);
  settings.set('whatsappMessage', input.whatsappMessage);
  await settings.save();
  return getContact();
}
