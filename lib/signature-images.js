import 'server-only';
import { cache } from 'react';
import { database, hasDatabase } from './db';

export const DEFAULT_SIGNATURE_IMAGES = ['/uploads/sign1.jpeg', '/uploads/sign2.jpg'];

export const getSignatureImages = cache(async function getSignatureImages() {
  if (!hasDatabase()) return DEFAULT_SIGNATURE_IMAGES;
  const settings = await (await database()).collection('store_settings').findOne({ _id: 'signature-images' });
  return settings?.images ?? DEFAULT_SIGNATURE_IMAGES;
});
