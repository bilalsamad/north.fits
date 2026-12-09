import { getProducts } from '../lib/catalog';
import { isIndexableSite, siteOrigin, storefrontPages } from '../lib/site';
import { productPath } from '../lib/shop';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  if (!isIndexableSite()) return [];
  const origin = siteOrigin();
  const products = await getProducts();
  return [...Object.keys(storefrontPages), ...products.map(product => productPath(product.slug))]
    .map(path => ({ url: origin + path }));
}
