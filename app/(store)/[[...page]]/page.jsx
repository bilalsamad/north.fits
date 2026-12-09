import { notFound } from 'next/navigation';
import { getProducts } from '../../../lib/catalog';
import { seoMetadata } from '../../../lib/site';
import * as Pages from '../../../components/ShopPages';
import Store from '../../../components/Store';

export const dynamic = 'force-dynamic';

const pages = {
  '': [Pages.IndexPageContent, 'North Fits', 'Shop North Fits hoodies, tops and tailored trousers in Pakistan.'],
  about: [Pages.AboutPageContent, 'About', 'Meet North Fits, the Pakistani clothing brand for premium wardrobe essentials.'],
  arrivals: [Pages.ArrivalsPageContent, 'New Arrivals', 'Shop the latest North Fits outfits, hoodies and trousers.'],
  bottoms: [Pages.BottomsPageContent, 'Bottoms', 'Explore the North Fits collection of tailored and relaxed-fit trousers.'],
  tops: [Pages.TopsPageContent, 'Tops', 'Explore signature hoodies and outfits from North Fits.'],
  collections: [Pages.CollectionsPageContent, 'Collections', 'Explore the full North Fits clothing collection.'],
};

async function pageKey(params) {
  const { page = [] } = await params;
  const key = page.join('/');
  if (!Object.hasOwn(pages, key)) notFound();
  return key;
}

export async function generateMetadata({ params }) {
  const key = await pageKey(params);
  const [, title, description] = pages[key];
  const metadata = seoMetadata('/' + key, title, description);
  return key ? metadata : { ...metadata, title: { absolute: title } };
}

export default async function ShopPage({ params }) {
  const key = await pageKey(params);
  const [Content] = pages[key];
  const products = await getProducts();
  return <Store current={'/' + key} products={products}>
    <Content products={products} />
  </Store>;
}
