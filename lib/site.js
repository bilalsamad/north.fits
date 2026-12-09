import 'server-only';

import { SITE_NAME } from './shop';

export const SITE_LOGO = '/NORTH%20FITS%20LOGO.png';
export const STORE_SHARE_IMAGE = '/uploads/hero.png';
export const STORE_DESCRIPTION = 'Shop North Fits hoodies, outfits and tailored trousers in Pakistan. Explore new arrivals and signature collections.';

export const storefrontPages = {
  '/': { title: 'North Fits | Hoodies, Outfits & Trousers in Pakistan', description: STORE_DESCRIPTION },
  '/about': { title: 'About North Fits', description: 'Meet North Fits, a Pakistani clothing brand for premium everyday outfits and tailored trousers.' },
  '/arrivals': { title: 'New Arrivals', description: 'Shop the latest North Fits hoodies, outfits and trousers. Browse new colours, cuts and everyday essentials.' },
  '/bottoms': { title: 'Trousers & Bottoms', description: 'Shop tailored, relaxed-fit and baggy trousers from North Fits, with delivery across Pakistan.' },
  '/tops': { title: 'Hoodies, Tops & Outfits', description: 'Explore North Fits signature hoodies, tops and outfits. Shop apparel with delivery across Pakistan.' },
  '/collections': { title: 'All Collections', description: 'Browse all North Fits collections, from signature hoodies and outfits to tailored and relaxed-fit trousers.' },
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
