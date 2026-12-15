import 'server-only';

import { SITE_NAME } from './shop';

export const SITE_LOGO = '/NORTH%20FITS%20LOGO.png';
export const STORE_SHARE_IMAGE = '/uploads/hero.png';
export const STORE_DESCRIPTION = 'Shop men’s outfits, signature hoodies and baggy trousers online at North Fits, a Pakistani clothing brand delivering across Pakistan.';

export const storefrontPages = {
  '/': { title: 'North Fits | Men’s Clothing Brand in Pakistan', description: STORE_DESCRIPTION },
  '/about': { title: 'About Our Pakistani Menswear Brand', description: 'Meet North Fits, a Pakistani men’s clothing brand designing everyday outfits, signature hoodies and relaxed trousers.' },
  '/arrivals': { title: 'New Arrivals', description: 'Shop the latest North Fits hoodies, outfits and trousers. Browse new colours, cuts and everyday essentials.' },
  '/bottoms': { title: 'Men’s Trousers & Bottoms in Pakistan', description: 'Shop men’s baggy, straight-leg and relaxed-fit trousers from North Fits. Browse styles available for delivery across Pakistan.' },
  '/tops': { title: 'Men’s Hoodies & Tops in Pakistan', description: 'Shop men’s hoodies and tops at North Fits. Browse our signature hoodie collection and see available colours and sizes, with delivery across Pakistan.' },
  '/collections': { title: 'Men’s Outfits & Clothing Collections', description: 'Explore men’s outfits at North Fits. Browse signature hoodies, tops and trousers for everyday wear, with delivery across Pakistan.' },
};

export function siteOrigin() {
  if (!process.env.SITE_URL) return undefined;
  const url = new URL(process.env.SITE_URL);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('SITE_URL must be an HTTP(S) site origin');
  }
  return url.origin;
}

export function isIndexableSite() {
  return Boolean(siteOrigin()) && process.env.NODE_ENV !== 'development' &&
    process.env.VERCEL_ENV !== 'preview' && process.env.VERCEL_ENV !== 'development';
}

export function seoMetadata(path, title, description, image = STORE_SHARE_IMAGE) {
  const origin = siteOrigin();
  const isHome = path === '/';
  const socialTitle = isHome ? title : title + ' | ' + SITE_NAME;
  const socialImages = origin ? [{ url: origin + image, alt: isHome ? SITE_NAME : title }] : [];
  return {
    title: isHome ? { absolute: title } : title,
    description,
    alternates: origin ? { canonical: origin + path } : undefined,
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_PK',
      title: socialTitle,
      description,
      ...(origin && { url: origin + path, images: socialImages }),
    },
    twitter: { card: 'summary_large_image', title: socialTitle, description, images: socialImages },
  };
}
