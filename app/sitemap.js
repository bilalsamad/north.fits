import { getProducts } from '../lib/catalog';
import { siteOrigin } from '../lib/site';
import { productPath } from '../lib/shop';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const origin = siteOrigin();
  if (!origin) return [];
  const products = await getProducts();
  return ['/', '/arrivals', '/bottoms', '/tops', '/collections', '/about', ...products.map(p => productPath(p.slug))]
    .map(path => ({ url: origin + path }));
}
